package com.fiao.panama.actualizar

import java.io.File
import java.io.Serializable
import java.net.URI
import java.security.MessageDigest

/** Lo que FIA'O publicó sobre la versión nueva (tabla app_releases, leída por src/native/updates.js). */
data class Anuncio(
    val url: String,
    val huella: String?, // SHA-256 opcional: va detrás de "#sha256=" en la dirección del APK
    val version: String,
    val codigo: Long,
    val novedades: String,
    val obligatoria: Boolean,
    val idioma: String,
) : Serializable {
    companion object {
        private val HUELLA = Regex("sha256=([0-9a-fA-F]{64})")

        fun validar(url: String?, version: String?, codigo: Long?, novedades: String?, obligatoria: Boolean, idioma: String?, pruebas: Boolean = false): Anuncio? {
            if (url == null || version == null || codigo == null || codigo <= 0) return null
            if (!Regex("\\d+\\.\\d+\\.\\d+([-+][0-9A-Za-z.-]+)?").matches(version) || version.length > 40) return null
            val uri = runCatching { URI(url) }.getOrNull() ?: return null
            // Solo cifrado. La excepción es el servidor simulado de esta computadora, y solo en APK de prueba.
            val local = pruebas && uri.scheme == "http" && uri.host == "127.0.0.1"
            if ((uri.scheme != "https" && !local) || uri.host.isNullOrEmpty() || uri.userInfo != null) return null
            if (uri.path?.lowercase()?.endsWith(".apk") != true) return null
            // Un resumen mal escrito no se ignora: se rechaza el anuncio.
            val huella = uri.rawFragment?.let { HUELLA.matchEntire(it)?.groupValues?.get(1)?.lowercase() ?: return null }
            val idiomaValidado = when (idioma) {
                "en", "zh-Hans", "zh-Hant-TW" -> idioma
                else -> "es"
            }
            return Anuncio(url.substringBefore('#'), huella, version, codigo, novedades.orEmpty().take(2000).trim(), obligatoria, idiomaValidado)
        }
    }
}

enum class Motivo { RED, ESPACIO, ARCHIVO, HUELLA, PAQUETE, FIRMA, VERSION, ANDROID, INSTALAR, BLOQUEADA }

/** Datos de un APK (el descargado) o de la app instalada. firmas = SHA-256 de sus certificados. */
data class DatosApk(val paquete: String, val codigo: Long, val minSdk: Int, val firmas: Set<String>)

/**
 * Lo que tiene que cumplir el archivo para ofrecer su instalación; null = todo bien.
 * La prueba de autenticidad es la firma: tiene que ser la misma con la que está firmada la app instalada, y esa llave solo
 * la tiene quien publica FIA'O. Android vuelve a comprobarla al instalar.
 */
fun revisarApk(nuevo: DatosApk?, instalada: DatosApk, anuncio: Anuncio, sdk: Int): Motivo? = when {
    nuevo == null -> Motivo.ARCHIVO
    nuevo.paquete != instalada.paquete -> Motivo.PAQUETE
    nuevo.firmas.isEmpty() || nuevo.firmas != instalada.firmas -> Motivo.FIRMA
    nuevo.codigo <= instalada.codigo || nuevo.codigo != anuncio.codigo -> Motivo.VERSION
    nuevo.minSdk > sdk -> Motivo.ANDROID
    else -> null
}

fun sha256(bytes: ByteArray): String = MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

fun sha256(archivo: File): String {
    val resumen = MessageDigest.getInstance("SHA-256")
    archivo.inputStream().use { entrada ->
        val trozo = ByteArray(64 * 1024)
        while (true) {
            val leidos = entrada.read(trozo)
            if (leidos < 0) break
            resumen.update(trozo, 0, leidos)
        }
    }
    return resumen.digest().joinToString("") { "%02x".format(it) }
}
