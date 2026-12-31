package com.fiao.panama

import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.os.Build
import android.os.LocaleList
import android.os.ParcelFileDescriptor
import android.util.Log
import android.view.View
import android.widget.FrameLayout
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.core.graphics.createBitmap
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.compose
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.fiao.panama.marca.contextoEn
import com.fiao.panama.widget.AnotarWidget
import com.fiao.panama.widget.CobrarWidget
import com.fiao.panama.widget.Dia
import com.fiao.panama.widget.DiaWidget
import com.fiao.panama.widget.fuenteParaCifra
import com.fiao.panama.widget.Resumen
import com.fiao.panama.widget.ResumenGuardado
import com.fiao.panama.widget.ResumenWidget
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Dibuja los widgets de verdad, con datos inventados, y deja las imágenes en files/muestras de la app.
 * De ahí salen las vistas previas del selector (res/drawable*-xxhdpi/muestra_*.webp) y las capturas de cada tamaño.
 * Solo en un emulador: borra el resumen guardado. gradlew connectedDebugAndroidTest
 */
@RunWith(AndroidJUnit4::class)
class MuestrasTest {
    private fun shell(comando: String): String {
        val descriptor = InstrumentationRegistry.getInstrumentation().uiAutomation.executeShellCommand(comando)
        return ParcelFileDescriptor.AutoCloseInputStream(descriptor).bufferedReader().use { it.readText() }
    }

    private val app: Context = InstrumentationRegistry.getInstrumentation().targetContext
    private val carpeta = File(app.filesDir, "muestras").apply { mkdirs() }
    private val ahora = System.currentTimeMillis()
    private val hoy = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = TimeZone.getTimeZone("America/Panama") }.format(Date(ahora))
    private val dia = Dia(hoy, 3, 1850, 2, 4275, 2640)
    private fun resumen(idioma: String, dia: Dia? = this.dia, sinSubir: Int = 0, vencido: Long = 8640, calculado: Long = ahora) =
        Resumen.validar(24850, vencido, sinSubir, calculado, idioma, dia)!!

    init {
        // Gradle puede desinstalar la app al terminar: en un teléfono de verdad se perdería lo que falta por subir.
        check(Build.HARDWARE in setOf("ranchu", "goldfish")) { "Solo en un emulador" }
        TimeZone.setDefault(TimeZone.getTimeZone("America/Panama"))
        Log.i("MuestrasTest", "TARGET_PACKAGE=${app.packageName}")
    }

    @After fun limpiar() { if (ResumenGuardado.ocultas(app)) ResumenGuardado.alternarOcultas(app); ResumenGuardado.borrar(app) }

    private fun dibujar(widget: GlanceAppWidget, ancho: Int, alto: Int, idioma: String, oscuro: Boolean, nombre: String, letra: Float = 1f) {
        val base = app.contextoEn(idioma, oscuro)
        val context = base.createConfigurationContext(Configuration(base.resources.configuration).apply { densityDpi = 480; fontScale = letra })
        val vistas = runBlocking { widget.compose(context, size = DpSize(ancho.dp, alto.dp)) }
        InstrumentationRegistry.getInstrumentation().runOnMainSync {
            val marco = FrameLayout(context)
            marco.addView(vistas.apply(context, marco), FrameLayout.LayoutParams(-1, -1))
            marco.measure(View.MeasureSpec.makeMeasureSpec(ancho * 3, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(alto * 3, View.MeasureSpec.EXACTLY))
            marco.layout(0, 0, ancho * 3, alto * 3)
            val mapa = createBitmap(ancho * 3, alto * 3)
            marco.draw(Canvas(mapa))
            File(carpeta, "$nombre.png").outputStream().use { mapa.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    @Test fun vistasPrevias() {
        for (idioma in listOf("es", "en", "zh-Hans", "zh-Hant-TW")) for (oscuro in listOf(false, true)) {
            ResumenGuardado.guardar(app, resumen(idioma))
            val sufijo = "$idioma-${if (oscuro) "noche" else "dia"}"
            dibujar(ResumenWidget(), 320, 164, idioma, oscuro, "muestra_resumen-$sufijo")
            dibujar(AnotarWidget(), 230, 52, idioma, oscuro, "muestra_anotar-$sufijo")
            dibujar(CobrarWidget(), 164, 164, idioma, oscuro, "muestra_cobrar-$sufijo")
            dibujar(DiaWidget(), 320, 150, idioma, oscuro, "muestra_dia-$sufijo")
        }
        val pngs = carpeta.listFiles()?.filter { it.isFile && it.name.startsWith("muestra_") && it.extension == "png" }.orEmpty()
        assertEquals("deben guardarse los 4 widgets × 4 locales × 2 temas", 32, pngs.size)
        assertTrue("todas las muestras deben tener contenido", pngs.all { it.length() > 0 })
        Log.i("MuestrasTest", "Muestras guardadas en ${carpeta.absolutePath}: ${pngs.size} PNG")
        // Copia a Download mediante shell mientras el APK de destino sigue instalado.
        // Gradle puede desinstalar el paquete al terminar connectedDebugAndroidTest.
        val compartidas = "/sdcard/Download/fiao-widget-previews"
        shell("rm -rf '$compartidas' && mkdir -p '$compartidas'")
        for (png in pngs) {
            val destino = "$compartidas/${png.name}"
            val salida = shell("run-as '${app.packageName}' cat '${png.absolutePath}' > '$destino' 2>&1; echo __EXIT__:\\$?")
            assertTrue("No se pudo exportar ${png.name}: $salida", salida.contains("__EXIT__:0"))
        }
        val copiadas = shell("find '$compartidas' -maxdepth 1 -type f -name 'muestra_*.png' | wc -l").trim().toInt()
        assertEquals("Android debe dejar 32 PNG accesibles a CI", 32, copiadas)
        Log.i("MuestrasTest", "PNG exportados a Download: $copiadas")
    }

    @Test fun lasEtiquetasChinasSeDibujanConGlifosDelSistema() {
        val casos = listOf(
            "zh-Hans" to ("zh-CN" to "客户账户"),
            "zh-Hant-TW" to ("zh-TW" to "客戶帳戶"),
        )
        for ((idioma, caso) in casos) {
            val (tag, etiqueta) = caso
            val context = app.contextoEn(idioma)
            val pincel = Paint().apply {
                typeface = fuenteParaCifra(context, etiqueta, R.font.poppins_negrita)
                textLocales = LocaleList.forLanguageTags(tag)
            }
            val faltantes = etiqueta.filterNot { pincel.hasGlyph(it.toString()) }.toSet()
            assertTrue("$idioma: faltan glifos del sistema para $etiqueta: $faltantes", faltantes.isEmpty())
            val numeros = Paint().apply { typeface = fuenteParaCifra(context, "0123456789", R.font.poppins_negrita) }
            val faltantesNumeros = "0123456789".filterNot { numeros.hasGlyph(it.toString()) }.toSet()
            assertTrue("$idioma: Poppins conserva todos los dígitos: $faltantesNumeros", faltantesNumeros.isEmpty())
        }
    }

    @Test fun losWidgetsUsanElPluralChinoSinFormasLatinas() {
        val casos = listOf(
            Triple("zh-Hans", "1 位逾期客户", "2 位逾期客户"),
            Triple("zh-Hant-TW", "1 位逾期客戶", "2 位逾期客戶"),
        )
        for ((idioma, uno, dos) in casos) {
            val recursos = app.contextoEn(idioma).resources
            assertEquals(uno, recursos.getQuantityString(R.plurals.w_atrasados, 1, 1))
            assertEquals(dos, recursos.getQuantityString(R.plurals.w_atrasados, 2, 2))
        }
    }
    @Test fun estados() {
        val todos = listOf("anotar" to AnotarWidget(), "cobrar" to CobrarWidget(), "dia" to DiaWidget())
        fun caso(nombre: String, letra: Float = 1f) = todos.forEach { (n, w) ->
            for ((x, y) in listOf(120 to 110, 164 to 164, 250 to 110, 340 to 164)) dibujar(w, x, y, "es", false, "caso-$nombre-$n-${x}x$y", letra)
        }
        ResumenGuardado.borrar(app); caso("sin-sesion")
        ResumenGuardado.guardar(app, resumen("es", dia = null)); caso("sin-dia")
        ResumenGuardado.guardar(app, resumen("es")); caso("normal"); caso("letra", 1.3f)
        ResumenGuardado.guardar(app, resumen("es", dia.copy(atrasados = 0), sinSubir = 2, vencido = 0)); caso("al-dia-sin-subir")
        ResumenGuardado.guardar(app, resumen("es", calculado = ahora - 3 * 86_400_000L)); caso("viejo")
        ResumenGuardado.guardar(app, resumen("es")); ResumenGuardado.alternarOcultas(app); caso("ocultas")
    }

    @Test fun borrarNoDejaNadaSalvoLaPreferencia() {
        ResumenGuardado.alternarOcultas(app)
        ResumenGuardado.guardar(app, resumen("es"))
        assertEquals(dia, ResumenGuardado.leer(app)!!.dia)
        ResumenGuardado.guardar(app, resumen("es", dia = null))
        assertNull("lo del dia anterior no se mezcla con el total nuevo", ResumenGuardado.leer(app)!!.dia)
        // Aunque lo guardado esté corrupto, cerrar sesión lo borra.
        app.getSharedPreferences("fiao_widget", Context.MODE_PRIVATE).edit().putLong("vencido", 99_999_999).commit()
        assertNull(ResumenGuardado.leer(app))
        assertTrue(ResumenGuardado.hayDatos(app))
        ResumenGuardado.borrar(app)
        assertFalse(ResumenGuardado.hayDatos(app))
        assertTrue(ResumenGuardado.ocultas(app))
    }
}
