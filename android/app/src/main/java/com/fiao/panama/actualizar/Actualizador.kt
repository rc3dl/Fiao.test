package com.fiao.panama.actualizar

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.IntentCompat
import androidx.core.content.pm.PackageInfoCompat
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface Paso {
    /** parcial = bytes que ya se habían bajado antes de una interrupción. */
    data class Inicio(val parcial: Long = 0) : Paso
    data class Descargando(val leido: Long, val total: Long) : Paso
    data object Comprobando : Paso
    data object Lista : Paso
    data object Instalando : Paso
    data class Fallo(val motivo: Motivo) : Paso
}

/**
 * Descarga, comprueba e instala una versión nueva. Vive con el proceso y no con la pantalla: salir de ella no corta la descarga.
 * Si Android cierra la app a medias, lo descargado queda en el teléfono y se continúa desde ahí.
 */
object Actualizador {
    private val ambito = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val estado = MutableStateFlow<Paso>(Paso.Inicio())
    val paso = estado.asStateFlow()

    private var anuncio: Anuncio? = null
    private var trabajo: Job? = null

    private fun carpeta(context: Context) = File(context.filesDir, "actualizacion")
    private fun apk(context: Context, a: Anuncio) = File(carpeta(context), "fiao-${a.codigo}.apk")
    private fun parcial(context: Context, a: Anuncio) = File(carpeta(context), "fiao-${a.codigo}.parcial")
    private fun etiqueta(context: Context, a: Anuncio) = File(carpeta(context), "fiao-${a.codigo}.etag")

    /** Al abrir la app: los archivos de versiones ya instaladas no hacen falta. */
    fun limpiar(context: Context) {
        ambito.launch {
            val instalada = instalada(context).codigo
            carpeta(context).listFiles()?.forEach { archivo ->
                val codigo = Regex("fiao-(\\d+)\\..*").matchEntire(archivo.name)?.groupValues?.get(1)?.toLongOrNull()
                if (codigo == null || codigo <= instalada) archivo.delete()
            }
        }
    }

    fun preparar(context: Context, nuevo: Anuncio) {
        val antes = anuncio
        val mismo = antes != null && antes.url == nuevo.url && antes.codigo == nuevo.codigo && antes.huella == nuevo.huella
        val anterior = trabajo
        // Si la persona salió antes de ver la pregunta de Android, la respuesta no llega nunca: se ofrece instalar otra vez.
        val colgada = estado.value == Paso.Instalando && anterior?.isActive != true
        anuncio = nuevo
        if (mismo && estado.value !is Paso.Fallo && !colgada) return
        val app = context.applicationContext
        trabajo = ambito.launch {
            anterior?.cancelAndJoin() // dos descargas no pueden escribir en el mismo archivo
            if (apk(app, nuevo).exists()) {
                estado.value = Paso.Comprobando
                estado.value = revisar(app, nuevo)
            } else {
                estado.value = Paso.Inicio(parcial(app, nuevo).length())
            }
        }
    }

    fun descargar(context: Context) {
        val a = anuncio ?: return
        if (trabajo?.isActive == true) return
        val app = context.applicationContext
        estado.value = Paso.Descargando(parcial(app, a).length(), 0)
        trabajo = ambito.launch {
            val fin = try {
                bajar(app, a)
            } catch (error: CancellationException) {
                throw error
            } catch (_: IOException) {
                Paso.Fallo(Motivo.RED)
            }
            estado.value = fin
            if (fin == Paso.Comprobando) estado.value = revisar(app, a)
        }
    }

    fun cancelar(context: Context) {
        val a = anuncio ?: return
        val app = context.applicationContext
        ambito.launch {
            trabajo?.cancelAndJoin()
            estado.value = Paso.Inicio(parcial(app, a).length())
        }
    }

    private suspend fun bajar(app: Context, a: Anuncio): Paso {
        carpeta(app).mkdirs()
        val destino = parcial(app, a)
        val marca = etiqueta(app, a)
        var desde = destino.length()
        val conexion = URL(a.url).openConnection() as HttpURLConnection
        try {
            conexion.connectTimeout = 15_000
            conexion.readTimeout = 20_000
            conexion.instanceFollowRedirects = false // el archivo está donde se anunció o no está
            conexion.setRequestProperty("Accept-Encoding", "identity")
            val version = marca.takeIf { it.exists() }?.readText()
            if (desde > 0 && version != null) {
                conexion.setRequestProperty("Range", "bytes=$desde-")
                conexion.setRequestProperty("If-Range", version) // si el archivo cambió, el servidor lo manda entero
            }
            when (conexion.responseCode) {
                HttpURLConnection.HTTP_PARTIAL -> Unit
                HttpURLConnection.HTTP_OK -> desde = 0
                416 -> { destino.delete(); marca.delete(); return Paso.Fallo(Motivo.ARCHIVO) }
                else -> return Paso.Fallo(Motivo.RED)
            }
            val falta = conexion.contentLengthLong
            val total = if (falta > 0) desde + falta else 0
            // Hace falta sitio para el archivo y para la copia que hace el instalador.
            if (total > 0 && carpeta(app).usableSpace < falta + total) return Paso.Fallo(Motivo.ESPACIO)
            conexion.getHeaderField("ETag")?.takeIf { !it.startsWith("W/") }?.let(marca::writeText) ?: marca.delete()

            var leido = desde
            var avisado = 0L
            conexion.inputStream.use { entrada ->
                FileOutputStream(destino, desde > 0).use { salida ->
                    val trozo = ByteArray(64 * 1024)
                    while (true) {
                        kotlin.coroutines.coroutineContext.ensureActive()
                        val n = entrada.read(trozo)
                        if (n < 0) break
                        salida.write(trozo, 0, n)
                        leido += n
                        val ahora = System.currentTimeMillis()
                        if (ahora - avisado > 100) { avisado = ahora; estado.value = Paso.Descargando(leido, total) }
                    }
                }
            }
            if (total > 0 && leido != total) return Paso.Fallo(Motivo.RED)
        } finally {
            conexion.disconnect()
        }
        marca.delete()
        return if (destino.renameTo(apk(app, a))) Paso.Comprobando else Paso.Fallo(Motivo.ARCHIVO)
    }

    /** Un archivo que no pasa la revisión se borra: no se guarda ni se ofrece. */
    private fun revisar(app: Context, a: Anuncio): Paso {
        val archivo = apk(app, a)
        val motivo = when {
            a.huella != null && sha256(archivo) != a.huella -> Motivo.HUELLA
            else -> revisarApk(datos(app, archivo), instalada(app), a, Build.VERSION.SDK_INT)
        }
        if (motivo == null) return Paso.Lista
        archivo.delete()
        return Paso.Fallo(motivo)
    }

    /** Desde Android 8 cada app necesita permiso para instalar; antes lo pide el propio instalador. */
    fun puedeInstalar(context: Context) = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()

    fun instalar(context: Context) {
        val a = anuncio ?: return
        if (trabajo?.isActive == true) return
        val app = context.applicationContext
        estado.value = Paso.Instalando
        trabajo = ambito.launch {
            val previo = revisar(app, a) // el archivo pudo cambiar desde que se comprobó
            if (previo != Paso.Lista) { estado.value = previo; return@launch }
            val instalador = app.packageManager.packageInstaller
            var sesion = -1
            try {
                instalador.mySessions.forEach { runCatching { instalador.abandonSession(it.sessionId) } }
                val archivo = apk(app, a)
                val datos = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                datos.setAppPackageName(app.packageName)
                datos.setSize(archivo.length())
                sesion = instalador.createSession(datos)
                instalador.openSession(sesion).use { s ->
                    s.openWrite("fiao.apk", 0, archivo.length()).use { salida ->
                        archivo.inputStream().use { it.copyTo(salida) }
                        s.fsync(salida)
                    }
                    s.commit(aviso(app, sesion).intentSender)
                }
            } catch (_: IOException) {
                if (sesion >= 0) runCatching { instalador.abandonSession(sesion) }
                estado.value = Paso.Fallo(Motivo.ESPACIO)
            } catch (_: SecurityException) {
                estado.value = Paso.Fallo(Motivo.BLOQUEADA)
            }
        }
    }

    private fun aviso(app: Context, sesion: Int): PendingIntent {
        // Mutable porque el instalador añade el resultado; el destino es explícito, así que nadie más lo recibe.
        val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
        val intent = Intent(app, ResultadoReceiver::class.java).setPackage(app.packageName)
        return PendingIntent.getBroadcast(app, sesion, intent, PendingIntent.FLAG_UPDATE_CURRENT or mutable)
    }

    /** Respuesta del instalador. Si todo va bien, Android cierra la app para reemplazarla y no llega nada más. */
    fun resultado(context: Context, intent: Intent) {
        when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                val confirmar = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)
                if (confirmar == null) { estado.value = Paso.Fallo(Motivo.INSTALAR); return }
                runCatching { context.startActivity(confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                    .onFailure { estado.value = Paso.Fallo(Motivo.INSTALAR) }
            }
            PackageInstaller.STATUS_SUCCESS -> Unit
            PackageInstaller.STATUS_FAILURE_ABORTED -> estado.value = Paso.Lista // la persona dijo que no: puede volver a intentarlo
            PackageInstaller.STATUS_FAILURE_STORAGE -> estado.value = Paso.Fallo(Motivo.ESPACIO)
            PackageInstaller.STATUS_FAILURE_BLOCKED -> estado.value = Paso.Fallo(Motivo.BLOQUEADA)
            PackageInstaller.STATUS_FAILURE_CONFLICT -> estado.value = Paso.Fallo(Motivo.FIRMA)
            PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> estado.value = Paso.Fallo(Motivo.ANDROID)
            else -> estado.value = Paso.Fallo(Motivo.INSTALAR)
        }
    }

    @Suppress("DEPRECATION")
    private val banderas = PackageManager.GET_SIGNATURES or (if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else 0)

    private fun instalada(context: Context): DatosApk = leer(context.packageManager.getPackageInfo(context.packageName, banderas))

    private fun datos(context: Context, archivo: File): DatosApk? =
        context.packageManager.getPackageArchiveInfo(archivo.path, banderas)?.let(::leer)

    @Suppress("DEPRECATION")
    private fun leer(info: PackageInfo): DatosApk {
        val modernas = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else null
        val firmas = (modernas?.takeIf { it.isNotEmpty() } ?: info.signatures).orEmpty()
        return DatosApk(info.packageName, PackageInfoCompat.getLongVersionCode(info), info.applicationInfo?.minSdkVersion ?: 0, firmas.map { sha256(it.toByteArray()) }.toSet())
    }
}
