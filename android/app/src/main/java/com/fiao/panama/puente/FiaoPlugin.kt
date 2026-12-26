package com.fiao.panama.puente

import android.appwidget.AppWidgetManager
import android.content.ClipData
import android.content.ComponentName
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.Build
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.WebView
import androidx.core.content.FileProvider
import com.fiao.panama.MainActivity
import com.fiao.panama.actualizar.ActualizarActivity
import com.fiao.panama.actualizar.Actualizador
import com.fiao.panama.actualizar.Anuncio
import com.fiao.panama.marca.TemaGuardado
import com.fiao.panama.widget.Dia
import com.fiao.panama.widget.Resumen
import com.fiao.panama.widget.ResumenGuardado
import com.fiao.panama.widget.ResumenWidgetReceiver
import com.fiao.panama.widget.repintarWidgets
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.File
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * El único puente propio entre React y Kotlin (en JavaScript: src/native/bridge.js).
 * Por aquí no pasan tokens, ni nombres de clientes, ni operaciones: la sesión y la cola siguen siendo de la parte web.
 * La única excepción es shareFile: un archivo que la persona pidió guardar o compartir.
 */
@CapacitorPlugin(name = "Fiao")
class FiaoPlugin : Plugin() {
    // De una en una y en orden: si no, un total viejo podría pisar al nuevo o reaparecer tras cerrar sesión.
    private val tareas = CoroutineScope(SupervisorJob() + Dispatchers.IO.limitedParallelism(1))

    override fun load() {
        Actualizador.limpiar(context)
        // Lo compartido hace más de una hora ya lo leyó la otra app: no se queda guardado en el teléfono.
        tareas.launch { if (System.currentTimeMillis() - compartidos().lastModified() > UNA_HORA) compartidos().deleteRecursively() }
    }

    override fun handleOnDestroy() {
        tareas.cancel()
    }

    /** La primera pantalla ya existe en la página. El logo se va cuando el WebView la tiene lista para dibujar. */
    @PluginMethod
    fun appReady(call: PluginCall) {
        activity.runOnUiThread {
            bridge.webView.postVisualStateCallback(0, object : WebView.VisualStateCallback() {
                override fun onComplete(requestId: Long) {
                    (activity as? MainActivity)?.lista = true
                }
            })
            call.resolve()
        }
    }

    /** Tema elegido en la página, para el fondo que queda detrás de ella. */
    @PluginMethod
    fun setTheme(call: PluginCall) {
        val oscuro = call.getBoolean("dark") ?: return call.reject("Invalid theme")
        TemaGuardado.guardar(context, oscuro)
        activity.runOnUiThread {
            (activity as? MainActivity)?.pintarFondo()
            call.resolve()
        }
    }

    /** Vibración corta del sistema al quedar guardado un movimiento. Respeta el ajuste del teléfono y no pide permiso. */
    @PluginMethod
    fun confirmHaptic(call: PluginCall) {
        activity.runOnUiThread {
            val tipo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
            bridge.webView.performHapticFeedback(tipo)
            call.resolve()
        }
    }

    @PluginMethod
    fun publishSummary(call: PluginCall) {
        val dia = Dia.de(call.getString("day"), call.getInt("lateCount"), call.getLongOrNull("dueToday"), call.getInt("dueTodayCount"), call.getLongOrNull("collected"), call.getLongOrNull("issued"))
        val resumen = Resumen.validar(call.getLongOrNull("outstanding"), call.getLongOrNull("overdue"), call.getInt("pending"), call.getLongOrNull("at"), call.getString("language"), dia)
            ?: return call.reject("Invalid summary")
        tareas.launch {
            if (ResumenGuardado.guardar(context, resumen)) repintarWidgets(context)
            call.resolve()
        }
    }

    @PluginMethod
    fun clearSummary(call: PluginCall) {
        tareas.launch {
            compartidos().deleteRecursively() // al cerrar sesión no quedan archivos con la cuenta
            if (ResumenGuardado.hayDatos(context)) ResumenGuardado.borrar(context)
            // Siempre, aunque ya no haya datos: si Android mató la app entre borrar y repintar, las cifras seguirían a la vista.
            repintarWidgets(context)
            call.resolve()
        }
    }

    /** Pide al lanzador que ponga el widget; la persona confirma. Existe desde Android 8. */
    @PluginMethod
    fun addWidget(call: PluginCall) {
        val gestor = AppWidgetManager.getInstance(context)
        val pedido = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && gestor.isRequestPinAppWidgetSupported &&
            gestor.requestPinAppWidget(ComponentName(context, ResumenWidgetReceiver::class.java), null, null)
        call.resolve(JSObject().put("supported", pedido))
    }

    /** Abre "Compartir" con un informe. El WebView no sabe descargar archivos creados en la página. */
    @PluginMethod
    fun shareFile(call: PluginCall) {
        val tipo = call.getString("mime")?.takeIf { it in TIPOS } ?: return call.reject("Unsupported file type")
        val nombre = call.getString("name")?.takeIf { NOMBRE.matches(it) } ?: return call.reject("Invalid file name")
        val datos = call.getString("data") ?: return call.reject("Missing data")
        tareas.launch {
            try {
                val carpeta = compartidos().apply { deleteRecursively(); mkdirs() }
                val archivo = File(carpeta, nombre).apply { writeBytes(Base64.decode(datos, Base64.DEFAULT)) }
                val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", archivo)
                val enviar = Intent(Intent.ACTION_SEND).setType(tipo).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                enviar.clipData = ClipData.newRawUri(nombre, uri)
                activity.runOnUiThread { activity.startActivity(Intent.createChooser(enviar, nombre)) }
                call.resolve()
            } catch (error: Exception) {
                call.reject("Could not share the file", error)
            }
        }
    }

    /** Abre la pantalla nativa de actualización. Lo que llega de la web se vuelve a comprobar allí. */
    @PluginMethod
    fun openUpdate(call: PluginCall) {
        val anuncio = Anuncio.validar(call.getString("url"), call.getString("versionName"), call.getLongOrNull("versionCode"), call.getString("notes"), call.getBoolean("mandatory") ?: false, call.getString("language"), pruebas())
            ?: return call.reject("Invalid release")
        activity.startActivity(ActualizarActivity.intent(context, anuncio, call.getBoolean("dark") ?: false))
        call.resolve()
    }

    private fun compartidos() = File(context.cacheDir, "compartir")

    private fun pruebas() = context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

    // Los números de JavaScript llegan como Int, Long o Double según su tamaño.
    private fun PluginCall.getLongOrNull(clave: String): Long? {
        val valor = data.opt(clave) as? Number ?: return null
        return valor.toLong().takeIf { it.toDouble() == valor.toDouble() }
    }

    private companion object {
        const val UNA_HORA = 3_600_000L
        val TIPOS = setOf("application/pdf", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        val NOMBRE = Regex("[\\p{L}\\p{N} _.'()-]{1,120}\\.(pdf|xlsx)")
    }
}
