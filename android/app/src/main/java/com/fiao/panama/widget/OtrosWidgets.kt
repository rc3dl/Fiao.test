package com.fiao.panama.widget

import android.content.Context
import android.text.format.DateFormat
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ColumnScope
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxHeight
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.semantics.contentDescription
import androidx.glance.semantics.semantics
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.fiao.panama.R
import com.fiao.panama.marca.localeDe
import com.fiao.panama.marca.recursosEn
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

private val BAJO = DpSize(110.dp, 48.dp)
private val CUADRADO = DpSize(120.dp, 110.dp)
private val MEDIO = DpSize(150.dp, 140.dp)
private val LARGO = DpSize(250.dp, 110.dp)
private val GRANDE = DpSize(250.dp, 150.dp)
private val LADOS = 30.dp

/** El widget no crece con la letra del teléfono: hasta un 15 % más cabe todo, y con más se pisarían los renglones. */
private const val TOPE = 1.15f

/** Dos botones y ninguna cifra: para quien no quiere enseñar cuánto le deben en la pantalla de inicio. */
class AnotarWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(BAJO, CUADRADO, LARGO))
    override suspend fun provideGlance(context: Context, id: GlanceId) = provideContent { ConResumen { resumen, _ -> Anotar(resumen?.idioma) } }
}
class AnotarWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = AnotarWidget() }

/** Cuántos van atrasados y cuánto suma, para saber si hoy hay que cobrar. Quiénes son se ve dentro de la app. */
class CobrarWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(CUADRADO, MEDIO, LARGO, GRANDE))
    override suspend fun provideGlance(context: Context, id: GlanceId) = provideContent { ConResumen { resumen, ocultas -> Cobrar(resumen, ocultas) } }
}
class CobrarWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = CobrarWidget() }

/** Lo cobrado y lo fiado en el día. */
class DiaWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(CUADRADO, MEDIO, LARGO, GRANDE))
    override suspend fun provideGlance(context: Context, id: GlanceId) = provideContent { ConResumen { resumen, ocultas -> TuDia(resumen, ocultas) } }
}
class DiaWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget: GlanceAppWidget = DiaWidget() }

@Composable
private fun Anotar(idioma: String?) {
    val textos = LocalContext.current.recursosEn(idioma)
    val size = LocalSize.current
    val fiado = @Composable { m: GlanceModifier -> Accion(textos.getString(R.string.w_fiado), textos.getString(R.string.atajo_fiado), R.drawable.ic_mas, R.drawable.widget_boton, R.color.fiao_sobre_amarillo, "fiado", m) }
    val pago = @Composable { m: GlanceModifier -> Accion(textos.getString(R.string.w_pago), textos.getString(R.string.atajo_pago), R.drawable.ic_billete, R.drawable.widget_boton_linea, R.color.fiao_texto, "pago", m) }
    // Aquí no cabe la hoja sin encoger los botones por debajo de lo que un dedo acierta: van solos.
    if (size.height < CUADRADO.height) {
        Row(GlanceModifier.fillMaxSize().appWidgetBackground(), verticalAlignment = Alignment.CenterVertically) {
            fiado(GlanceModifier.defaultWeight().height(48.dp))
            Spacer(GlanceModifier.width(6.dp))
            pago(GlanceModifier.defaultWeight().height(48.dp))
        }
        return
    }
    if (size.width < LARGO.width) {
        Column(GlanceModifier.fillMaxSize().appWidgetBackground()) {
            fiado(GlanceModifier.fillMaxWidth().defaultWeight())
            Spacer(GlanceModifier.height(8.dp))
            pago(GlanceModifier.fillMaxWidth().defaultWeight())
        }
        return
    }
    Hoja("panel") {
        Image(ImageProvider(R.drawable.logo_fiao), contentDescription = "FIA'O", modifier = GlanceModifier.width(59.dp).height(17.dp))
        Spacer(GlanceModifier.height(10.dp))
        Row(GlanceModifier.fillMaxWidth().defaultWeight()) {
            fiado(GlanceModifier.defaultWeight().fillMaxHeight())
            Spacer(GlanceModifier.width(8.dp))
            pago(GlanceModifier.defaultWeight().fillMaxHeight())
        }
    }
}

@Composable
private fun Cobrar(resumen: Resumen?, ocultas: Boolean) {
    val context = LocalContext.current
    val dia = resumen?.dia?.takeIf { !resumen.viejo(System.currentTimeMillis()) } ?: return Pedir(resumen)
    val textos = context.recursosEn(resumen.idioma)
    val size = LocalSize.current
    val alto = size.height > CUADRADO.height
    val ancho = size.width >= LARGO.width
    Hoja("panel") {
        // En el tamaño ancho y bajo la fecha sube al título: es lo que no puede faltar.
        Titulo(if (!ancho) null else if (alto) textos.getString(R.string.w_por_cobrar) else pie(context, resumen, hora = resumen.sinSubir == 0), resumen.idioma, ocultas)
        if (ocultas) {
            Ajustado("••", 24f, nombre = textos.getString(R.string.w_ocultas), idioma = resumen.idioma)
        } else if (dia.atrasados == 0) {
            Ajustado(textos.getString(R.string.w_nadie_atrasado), if (ancho) 20f else 16f, R.color.fiao_ok, idioma = resumen.idioma)
        } else {
            // "3 atrasados": el número manda y la palabra lo explica.
            Ajustado(textos.getQuantityString(R.plurals.w_atrasados, dia.atrasados, dia.atrasados), if (alto) 26f else 24f, R.color.fiao_acento, idioma = resumen.idioma)
            Aire()
            Ajustado(textos.getString(R.string.w_vencido, balboas(resumen.vencido)), 13f, idioma = resumen.idioma)
        }
        if (dia.vencen > 0 && !ocultas && (alto || dia.atrasados == 0) && dia.esHoy(System.currentTimeMillis())) {
            Aire()
            Ajustado(textos.getString(R.string.w_vence_el, escribirDia(dia.fecha, resumen.idioma, "dMMM"), balboas(dia.vence)), 12f, R.color.fiao_texto_suave, idioma = resumen.idioma)
        }
        if (alto || !ancho) Pie(context, resumen)
    }
}

@Composable
private fun TuDia(resumen: Resumen?, ocultas: Boolean) {
    val context = LocalContext.current
    val dia = resumen?.dia?.takeIf { !resumen.viejo(System.currentTimeMillis()) } ?: return Pedir(resumen)
    val textos = context.recursosEn(resumen.idioma)
    val size = LocalSize.current
    val alto = size.height > CUADRADO.height
    val ancho = size.width >= LARGO.width
    val importe = { centimos: Long -> if (ocultas) "B/. ••••" else balboas(centimos) }
    val nombre = { titulo: Int, centimos: Long -> textos.getString(titulo) + " " + if (ocultas) textos.getString(R.string.w_ocultas) else balboas(centimos) }
    val sinSubir = if (resumen.sinSubir > 0) textos.getString(R.string.w_sin_subir, resumen.sinSubir) else null
    val fecha = escribirDia(dia.fecha, resumen.idioma, if (ancho) "EEEdMMM" else "dMMM")
    Hoja("panel") {
        Titulo(if (ancho && !alto && sinSubir != null) "$fecha · $sinSubir" else fecha, resumen.idioma, ocultas)
        if (ancho) {
            val sitio = (size.width - LADOS - 12.dp) / 2
            Row(GlanceModifier.fillMaxWidth()) {
                listOf(Triple(R.string.w_cobrado, dia.cobrado, R.color.fiao_ok), Triple(R.string.w_fiaste, dia.fiado, R.color.fiao_texto)).forEach { (titulo, centimos, tinta) ->
                    Column(GlanceModifier.defaultWeight()) {
                        Ajustado(textos.getString(titulo), 12f, R.color.fiao_texto_suave, idioma = resumen.idioma)
                        Aire()
                        Cifra(importe(centimos), if (alto) 24f else 21f, sitio, tinta, TOPE, nombre = nombre(titulo, centimos), idioma = resumen.idioma)
                    }
                }
            }
        } else {
            Ajustado(textos.getString(R.string.w_cobrado), 11f, R.color.fiao_texto_suave, idioma = resumen.idioma)
            Ajustado(importe(dia.cobrado), if (alto) 24f else 18f, R.color.fiao_ok, nombre(R.string.w_cobrado, dia.cobrado), resumen.idioma)
            Aire()
            // En el tamaño mínimo no cabe el pie: si algo falta por subir, eso va antes que lo fiado.
            val aviso = sinSubir?.takeIf { !alto }
            Ajustado(aviso ?: textos.getString(R.string.w_fiaste_corto, importe(dia.fiado)), 12f, nombre = aviso ?: nombre(R.string.w_fiaste, dia.fiado), idioma = resumen.idioma)
        }
        if (alto) Pie(context, resumen)
    }
}

@Composable
private fun Hoja(destino: String, contenido: @Composable ColumnScope.() -> Unit) {
    Column(
        GlanceModifier.fillMaxSize().appWidgetBackground().background(ImageProvider(R.drawable.widget_hoja), ContentScale.FillBounds)
            .clickable(abrir(LocalContext.current, destino)).padding(horizontal = LADOS / 2, vertical = 12.dp),
        content = contenido,
    )
}

@Composable
private fun Titulo(texto: String?, idioma: String, ocultas: Boolean) {
    val size = LocalSize.current
    val ancho = size.width >= LARGO.width
    Row(GlanceModifier.fillMaxWidth().height(34.dp), verticalAlignment = Alignment.CenterVertically) {
        if (ancho || texto == null) Image(ImageProvider(R.drawable.logo_fiao), contentDescription = "FIA'O", modifier = GlanceModifier.width(45.dp).height(13.dp))
        if (ancho) Spacer(GlanceModifier.width(8.dp))
        Box(GlanceModifier.defaultWeight()) {
            if (texto != null) Cifra(texto, 12f, size.width - LADOS - 48.dp - if (ancho) 53.dp else 0.dp, R.color.fiao_texto_suave, TOPE, R.font.poppins_media, idioma = idioma)
        }
        Ojo(idioma, ocultas, false)
    }
}

/** Una línea que se encoge antes que cortarse: "B/. 86.4…" sería otra cifra. */
@Composable
private fun Ajustado(texto: String, cuerpo: Float, tinta: Int = R.color.fiao_texto, nombre: String = texto, idioma: String? = null) =
    Cifra(texto, cuerpo, LocalSize.current.width - LADOS, tinta, TOPE, letraDe(tinta), nombre, idioma)

private fun letraDe(tinta: Int) = if (tinta == R.color.fiao_texto_suave) R.font.poppins_media else R.font.poppins_negrita

/** Aire entre renglones, solo donde sobra alto. */
@Composable
private fun Aire() { if (LocalSize.current.height > CUADRADO.height) Spacer(GlanceModifier.height(5.dp)) }

@Composable
private fun ColumnScope.Pie(context: Context, resumen: Resumen) {
    val size = LocalSize.current
    Spacer(GlanceModifier.defaultWeight())
    Ajustado(pie(context, resumen, hora = size.width >= LARGO.width || (size.height > CUADRADO.height && resumen.sinSubir == 0)), 10.5f, R.color.fiao_texto_suave, idioma = resumen.idioma)
}

/** Sin sesión, o recién actualizada la app y todavía sin abrir: no se enseña ningún número. */
@Composable
private fun Pedir(resumen: Resumen?) = Hoja("panel") {
    Image(ImageProvider(R.drawable.logo_fiao), contentDescription = "FIA'O", modifier = GlanceModifier.width(66.dp).height(19.dp))
    Spacer(GlanceModifier.height(8.dp))
    val texto = LocalContext.current.recursosEn(resumen?.idioma).getString(if (resumen == null) R.string.w_entrar_corto else R.string.w_viejo)
    Text(texto, style = TextStyle(color(R.color.fiao_texto), 14.sp, FontWeight.Medium), maxLines = 3)
}

@Composable
private fun Accion(texto: String, nombre: String, icono: Int, fondo: Int, tinta: Int, destino: String, modifier: GlanceModifier) {
    Box(
        modifier.background(ImageProvider(fondo), ContentScale.FillBounds).clickable(abrir(LocalContext.current, destino)).semantics { contentDescription = nombre },
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(ImageProvider(icono), contentDescription = null, colorFilter = ColorFilter.tint(color(tinta)), modifier = GlanceModifier.size(18.dp))
            Spacer(GlanceModifier.width(4.dp))
            Text(texto, style = TextStyle(color(tinta), 14.sp, FontWeight.Bold), maxLines = 1)
        }
    }
}

/** "vie, 25 dic" a partir de 2026-12-25. Es una fecha sin hora: no depende de la zona del teléfono. */
internal fun escribirDia(fecha: String, idioma: String, partes: String): String {
    val utc = TimeZone.getTimeZone("UTC")
    val dia = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = utc }.parse(fecha) ?: return fecha
    val local = localeDe(idioma)
    return SimpleDateFormat(DateFormat.getBestDateTimePattern(local, partes), local).apply { timeZone = utc }.format(dia).replaceFirstChar { it.titlecase(local) }
}
