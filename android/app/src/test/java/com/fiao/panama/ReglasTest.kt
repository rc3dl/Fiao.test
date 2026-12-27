package com.fiao.panama

import com.fiao.panama.actualizar.Anuncio
import com.fiao.panama.actualizar.DatosApk
import com.fiao.panama.actualizar.Motivo
import com.fiao.panama.actualizar.revisarApk
import com.fiao.panama.actualizar.sha256
import com.fiao.panama.widget.Dia
import com.fiao.panama.widget.Resumen
import com.fiao.panama.widget.balboas
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Reglas que no necesitan un teléfono. Se corren con: gradlew testDebugUnitTest */
class ReglasTest {
    private val url = "https://proyecto.supabase.co/storage/v1/object/public/app-releases/fiao-1.0.9.apk"
    private val huella = "ab".repeat(32)
    private fun anuncio(url: String? = this.url, version: String? = "1.0.9", codigo: Long? = 10009, pruebas: Boolean = false) =
        Anuncio.validar(url, version, codigo, "Notas", false, "es", pruebas)

    @Test fun `el anuncio conserva los locales chinos y normaliza los desconocidos`() {
        assertEquals("zh-Hans", Anuncio.validar(url, "1.0.9", 10009, "", false, "zh-Hans")!!.idioma)
        assertEquals("zh-Hant-TW", Anuncio.validar(url, "1.0.9", 10009, "", false, "zh-Hant-TW")!!.idioma)
        assertEquals("es", Anuncio.validar(url, "1.0.9", 10009, "", false, "fr")!!.idioma)
    }

    @Test fun `el anuncio acepta la direccion publicada, con huella o sin ella`() {
        assertNull(anuncio()!!.huella)
        val con = anuncio("$url#sha256=${huella.uppercase()}")!!
        assertEquals(huella, con.huella)
        assertEquals("la huella no se pide al servidor", url, con.url)
    }

    @Test fun `el anuncio rechaza direcciones y versiones dudosas`() {
        val malas = listOf(null, "", "no es una url", url.replace("https", "http"), "https://u:p@a.com/x.apk", "https://a.com/x.exe",
            "https:///x.apk", "$url#sha256=corta", "$url#otra", "file:///sdcard/x.apk", "http://127.0.0.1/x.apk")
        malas.forEach { assertNull(it, anuncio(it)) }
        listOf(null, "", "1.0", "1.0.9; rm", "1.0.9\n").forEach { assertNull(it, anuncio(version = it)) }
        listOf(null, 0L, -1L).forEach { assertNull(anuncio(codigo = it)) }
    }

    @Test fun `http solo vale contra esta computadora y en APK de prueba`() {
        assertNotNull(anuncio("http://127.0.0.1:54400/x.apk", pruebas = true))
        assertNull(anuncio("http://192.168.0.2/x.apk", pruebas = true))
    }

    private val instalada = DatosApk("com.fiao.panama", 10007, 24, setOf("firma"))
    private val nueva = instalada.copy(codigo = 10009)
    private fun revisar(apk: DatosApk?, sdk: Int = 35) = revisarApk(apk, instalada, anuncio()!!, sdk)

    @Test fun `solo se ofrece un APK de FIA'O, firmado igual y mas nuevo`() {
        assertNull(revisar(nueva))
        assertEquals(Motivo.ARCHIVO, revisar(null))
        assertEquals(Motivo.PAQUETE, revisar(nueva.copy(paquete = "com.fiao.panama.falsa")))
        assertEquals(Motivo.FIRMA, revisar(nueva.copy(firmas = setOf("otra"))))
        assertEquals(Motivo.FIRMA, revisar(nueva.copy(firmas = emptySet())))
        assertEquals(Motivo.FIRMA, revisar(nueva.copy(firmas = setOf("firma", "otra"))))
        assertEquals("la misma version", Motivo.VERSION, revisar(nueva.copy(codigo = 10007)))
        assertEquals("mas nueva, pero no la anunciada", Motivo.VERSION, revisar(nueva.copy(codigo = 10010)))
        assertEquals(Motivo.ANDROID, revisar(nueva.copy(minSdk = 36)))
    }

    @Test fun `sha256 en hexadecimal`() =
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", sha256("abc".toByteArray()))

    @Test fun `el widget escribe el dinero como la app`() {
        assertEquals("B/. 0.05", balboas(5))
        assertEquals("B/. 1,234.50", balboas(123450))
        assertEquals("B/. 1,000,000.00", balboas(100_000_000))
    }

    @Test fun `el widget no ensena un resumen que no cuadra`() {
        val bueno = Resumen.validar(38020, 28140, 0, 1_000, "es")!!
        assertEquals("es", Resumen.validar(1, 0, 0, 1, "fr")!!.idioma)
        assertEquals("zh-Hans", Resumen.validar(1, 0, 0, 1, "zh-Hans")!!.idioma)
        assertEquals("zh-Hant-TW", Resumen.validar(1, 0, 0, 1, "zh-Hant-TW")!!.idioma)
        assertNull("vencido mayor que la deuda", Resumen.validar(100, 101, 0, 1, "es"))
        assertNull(Resumen.validar(-1, 0, 0, 1, "es"))
        assertNull(Resumen.validar(1, 0, -1, 1, "es"))
        assertNull(Resumen.validar(null, 0, 0, 1, "es"))
        assertNull(Resumen.validar(1, 0, 0, 0, "es"))
        val dia = 24 * 60 * 60 * 1000L
        assertFalse(bueno.viejo(1_000 + 2 * dia))
        assertTrue(bueno.viejo(1_001 + 2 * dia))
    }

    @Test fun `lo del dia que no cuadra se descarta sin tumbar el total`() {
        val dia = Dia("2026-12-25", 2, 1115, 1, 500, 700)
        fun con(d: Dia?, vencido: Long = 28140) = Resumen.validar(38020, vencido, 0, 1_000, "es", d)!!.dia
        assertEquals(dia, con(dia))
        assertNull("APK actualizado y todavia sin abrir", con(null))
        listOf("2026-02-30", "2026-13-01", "25/12/2026", "", "2026-12-25x").forEach { assertNull(it, con(dia.copy(fecha = it))) }
        assertNull("hay vencido y nadie atrasado", con(dia.copy(atrasados = 0)))
        assertNull("atrasados sin nada vencido", con(dia, vencido = 0))
        assertNull("vence mas de lo que queda", con(dia.copy(vence = 9881)))
        assertNull(con(dia.copy(vencen = 0)))
        listOf(dia.copy(cobrado = -1), dia.copy(fiado = -1), dia.copy(vence = -1), dia.copy(atrasados = -1)).forEach { assertNull(con(it)) }
        assertNull(Dia.de("2026-12-25", 1, null, 0, 0, 0))
    }

    @Test fun `el dia termina a medianoche de Panama`() {
        val dia = Dia("2026-12-25", 0, 0, 0, 0, 0)
        val medianoche = 1_798_261_200_000L // 26 dic 2026, 00:00 en Panama (05:00 UTC)
        assertTrue(dia.esHoy(medianoche - 1))
        assertFalse(dia.esHoy(medianoche))
    }
}
