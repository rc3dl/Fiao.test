package com.fiao.panama.widget

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.os.LocaleList
import android.text.format.DateFormat
import android.util.Log
import android.util.TypedValue
import androidx.compose.runtime.Composable
import androidx.core.content.res.ResourcesCompat
import androidx.core.graphics.createBitmap
import androidx.core.net.toUri
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.ActionParameters
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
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
import androidx.glance.color.ColorProvider
import androidx.glance.unit.ColorProvider
import com.fiao.panama.MainActivity
import com.fiao.panama.R
import com.fiao.panama.marca.localeDe
import com.fiao.panama.marca.recursosEn
import java.text.SimpleDateFormat
import java.util.Date
import kotlin.math.ceil

/**
 * Tamaños: una línea, tarjeta pequeña, tarjeta ancha y baja, con botones, y alta con la barra de lo vencido.
 * Los botones miden 48 dp: por debajo de 160 no caben con la cifra y el lanzador los cortaba.
 */
private val LINEA = DpSize(120.dp, 50.dp)
private val PEQUENO = DpSize(120.dp, 110.dp)
private val ANCHO = DpSize(250.dp, 110.dp)
private val MEDIANO = DpSize(250.dp, 160.dp)
private val ALTO = DpSize(250.dp, 200.dp)

class ResumenWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(LINEA, PEQUENO, ANCHO, MEDIANO, ALTO))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent { ConResumen { resumen, ocultas -> Tarjeta(resumen, ocultas) } }
    }
}

@Composable
internal fun ConResumen(contenido: @Composable (Resumen?, Boolean) -> Unit) {
    val context = LocalContext.current
    val cambios by ResumenGuardado.cambios.collectAsState()
    val (resumen, ocultas) = remember(cambios) { ResumenGuardado.leer(context) to ResumenGuardado.ocultas(context) }
    GlanceTheme { contenido(resumen, ocultas) }
}

/** Un widget que nadie puso no cuesta nada: Glance solo pinta los que están en la pantalla de inicio. */
suspend fun repintarWidgets(context: Context) {
    listOf(ResumenWidget(), AnotarWidget(), CobrarWidget(), DiaWidget())
        .forEach { widget -> runCatching { widget.updateAll(context) }.onFailure { Log.w("FiaoWidget", "No se pudo repintar", it) } } // uno que falle no frena a los demás
}

class ResumenWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ResumenWidget()
}

/** El ojo: quien tiene el teléfono en el mostrador puede tapar las cifras sin entrar a la app. */
class AlternarCifras : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        ResumenGuardado.alternarOcultas(context)
        repintarWidgets(context) // el ojo vale para todos
    }
}

/** Solo abre una pantalla; el fiado o el pago se escribe y se confirma dentro de la app. */
internal fun abrir(context: Context, destino: String) =
    actionStartActivity(
        Intent(Intent.ACTION_VIEW, "com.fiao.panama://app/$destino".toUri(), context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )

/** El color de día y el de noche viajan juntos: el lanzador elige sin tener que volver a dibujar el widget. */
@Composable
internal fun color(id: Int): ColorProvider {
    val context = LocalContext.current
    @Suppress("DEPRECATION")
    fun de(oscuro: Boolean) = androidx.compose.ui.graphics.Color(context.recursosEn(null, oscuro).getColor(id))
    return ColorProvider(day = de(false), night = de(true))
}

@Composable
private fun Tarjeta(resumen: Resumen?, ocultas: Boolean) {
    val context = LocalContext.current
    val size = LocalSize.current
    val textos = context.recursosEn(resumen?.idioma)
    val linea = size.height < PEQUENO.height
    val ancho = size.width >= ANCHO.width
    val botones = ancho && size.height >= MEDIANO.height
    val alto = size.height >= ALTO.height
    val margen = if (linea) 12.dp else 18.dp

    Column(
        modifier = GlanceModifier.fillMaxSize().appWidgetBackground()
            .background(ImageProvider(R.drawable.widget_hoja), ContentScale.FillBounds)
            .clickable(abrir(context, "panel"))
            .padding(horizontal = margen, vertical = if (linea) 6.dp else 14.dp),
        verticalAlignment = if (linea) Alignment.CenterVertically else Alignment.Top,
    ) {
        if (resumen == null) {
            if (!linea) {
                Image(ImageProvider(R.drawable.logo_fiao), contentDescription = "FIA'O", modifier = GlanceModifier.width(66.dp).height(19.dp))
                Spacer(GlanceModifier.height(8.dp))
            }
            Text(textos.getString(R.string.w_entrar), style = TextStyle(color(R.color.fiao_texto), if (linea) 12.sp else 14.sp, FontWeight.Medium), maxLines = 3)
            return@Column
        }

        val nadie = resumen.pendiente == 0L
        // En una línea no cabe el pie que dice de cuándo es la cifra: si ya es vieja, lo dice el título.
        val vieja = linea && resumen.viejo(System.currentTimeMillis())
        val titulo = if (vieja) textos.getString(R.string.w_debian, fecha(resumen, "dMMM")) else textos.getString(if (nadie) R.string.w_nadie else R.string.w_te_deben)
        val cifra = if (ocultas) "B/. ••••" else balboas(resumen.pendiente)
        val cuerpo = if (linea) 19f else if (ancho) 31f else 22f
        val sitio = size.width - margen * 2 - if (ancho && !linea) 48.dp else 0.dp

        // En el ancho, el ojo va al lado de la cifra. En el estrecho, sobre ella: así la cifra tiene todo el ancho.
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(GlanceModifier.defaultWeight()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (ancho && !linea) {
                        Image(ImageProvider(R.drawable.logo_fiao), contentDescription = null, modifier = GlanceModifier.width(45.dp).height(13.dp))
                        Spacer(GlanceModifier.width(8.dp))
                    }
                    Text(titulo, style = TextStyle(color(if (vieja) R.color.fiao_acento else R.color.fiao_texto_suave), if (linea) 11.sp else 13.sp, FontWeight.Medium), maxLines = 1)
                }
                if (ancho && !linea) Spacer(GlanceModifier.height(4.dp))
                if (linea || ancho) Cifra(cifra, cuerpo, sitio, idioma = resumen.idioma)
            }
            if (!linea) {
                Ojo(resumen.idioma, ocultas, ancho)
            }
        }
        if (!linea && !ancho) Cifra(cifra, cuerpo, sitio, idioma = resumen.idioma)

        if (linea) return@Column

        if (alto && !nadie && !ocultas) {
            Spacer(GlanceModifier.height(8.dp))
            Barra(resumen)
            Spacer(GlanceModifier.height(6.dp))
        }
        if (!nadie && !ocultas && (alto || !botones)) {
            val vencido = if (resumen.vencido > 0) textos.getString(R.string.w_vencido, balboas(resumen.vencido)) else textos.getString(R.string.w_a_tiempo)
            Text(vencido, style = TextStyle(color(if (resumen.vencido > 0) R.color.fiao_acento else R.color.fiao_ok), 13.sp, FontWeight.Medium), maxLines = 1)
        }
        Text(pie(context, resumen), style = TextStyle(color(R.color.fiao_texto_suave), 11.sp), maxLines = if (ancho) 1 else 2)

        if (botones) {
            Spacer(GlanceModifier.defaultWeight())
            Row(GlanceModifier.fillMaxWidth()) {
                Boton(textos.getString(R.string.w_fiado), R.drawable.widget_boton, R.color.fiao_sobre_amarillo, "fiado", GlanceModifier.defaultWeight())
                Spacer(GlanceModifier.width(8.dp))
                Boton(textos.getString(R.string.w_pago), R.drawable.widget_boton_linea, R.color.fiao_texto, "pago", GlanceModifier.defaultWeight())
            }
        }
    }
}

@Composable
internal fun Ojo(idioma: String, ocultas: Boolean, ancho: Boolean) {
    val nombre = LocalContext.current.recursosEn(idioma).getString(if (ocultas) R.string.w_mostrar else R.string.w_ocultar)
    val toque = if (ancho) GlanceModifier.size(48.dp) else GlanceModifier.width(48.dp).height(36.dp)
    Box(toque.clickable(actionRunCallback<AlternarCifras>()).semantics { contentDescription = nombre }, contentAlignment = if (ancho) Alignment.Center else Alignment.CenterEnd) {
        Image(ImageProvider(if (ocultas) R.drawable.ic_ojo_cerrado else R.drawable.ic_ojo), contentDescription = null, modifier = GlanceModifier.size(22.dp))
    }
}

/**
 * La cifra con la letra de FIA'O. Glance solo sabe usar la del sistema, así que se dibuja y el lanzador le pone el color.
 * Crece con el tamaño de letra del teléfono y, si no cabe, encoge antes que cortarse. TalkBack lee el texto.
 */
/** Poppins se empaqueta en subconjunto latino; los textos CJK usan la familia del sistema y su fallback completo. */
internal fun fuenteParaCifra(context: Context, texto: String, letra: Int): Typeface {
    if (texto.any { it.code > 0x024F }) {
        val familia = if (letra == R.font.poppins_media) "sans-serif-medium" else "sans-serif"
        val estilo = if (letra == R.font.poppins_media) Typeface.NORMAL else Typeface.BOLD
        return Typeface.create(familia, estilo)
    }
    return ResourcesCompat.getFont(context, letra) ?: Typeface.DEFAULT
}

@Composable
internal fun Cifra(texto: String, cuerpo: Float, sitio: Dp, tinta: Int = R.color.fiao_texto, tope: Float = Float.MAX_VALUE, letra: Int = R.font.poppins_negrita, nombre: String = texto, idioma: String? = null) {
    val context = LocalContext.current
    val pantalla = context.resources.displayMetrics
    val pincel = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG or Paint.LINEAR_TEXT_FLAG).apply {
        color = Color.WHITE
        typeface = fuenteParaCifra(context, texto, letra)
        val tag = when (idioma) { "zh-Hans" -> "zh-CN"; "zh-Hant-TW" -> "zh-TW"; "en" -> "en-PA"; else -> "es-PA" }
        textLocales = LocaleList.forLanguageTags(tag)
        textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, cuerpo, pantalla).coerceAtMost(cuerpo * tope * pantalla.density)
    }
    val cabe = sitio.value * pantalla.density
    val mide = pincel.measureText(texto)
    if (mide > cabe) pincel.textSize *= cabe / mide
    // Poppins trae mucho aire arriba y abajo: se recorta a lo que ocupan las cifras, la coma y la barra.
    val arriba = pincel.textSize * 0.86f
    val alto = pincel.textSize * 1.12f
    val mapa = createBitmap(ceil(pincel.measureText(texto)).toInt().coerceAtLeast(1), ceil(alto).toInt())
    Canvas(mapa).drawText(texto, 0f, arriba, pincel)
    Image(
        ImageProvider(mapa), contentDescription = nombre, contentScale = ContentScale.FillBounds, colorFilter = ColorFilter.tint(color(tinta)),
        modifier = GlanceModifier.width((mapa.width / pantalla.density).dp).height((mapa.height / pantalla.density).dp),
    )
}

@Composable
private fun Boton(texto: String, fondo: Int, tinta: Int, destino: String, modifier: GlanceModifier) {
    Box(
        modifier.height(48.dp).background(ImageProvider(fondo), ContentScale.FillBounds).clickable(abrir(LocalContext.current, destino)),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = TextStyle(color(tinta), 14.sp, FontWeight.Bold), maxLines = 1) }
}

/** "Al 24 dic, 5:40 p. m. · 2 sin subir": la cifra es una foto y siempre dice de cuándo, con el día: el widget puede seguir a la vista al día siguiente. */
internal fun pie(context: Context, resumen: Resumen, hora: Boolean = true): String {
    val textos = context.recursosEn(resumen.idioma)
    if (resumen.viejo(System.currentTimeMillis())) return textos.getString(R.string.w_viejo)
    val partes = mutableListOf(textos.getString(R.string.w_al, fecha(resumen, if (hora) "dMMM hmm a" else "dMMM")))
    if (resumen.sinSubir > 0) partes += textos.getString(R.string.w_sin_subir, resumen.sinSubir)
    return partes.joinToString(" · ")
}

private fun fecha(resumen: Resumen, partes: String): String {
    val idioma = localeDe(resumen.idioma)
    return SimpleDateFormat(DateFormat.getBestDateTimePattern(idioma, partes), idioma).format(Date(resumen.calculado))
}

/**
 * La misma barra del panel: lo vencido en rojo sobre lo que está a tiempo. Glance no reparte por porcentaje, así que se
 * dibuja la forma y el lanzador le pone el color: así cambia sola al pasar de claro a oscuro.
 */
@Composable
private fun Barra(resumen: Resumen) {
    val tramo = @Composable { parte: Float, tinta: Int ->
        Image(ImageProvider(pastilla(parte)), contentDescription = null, contentScale = ContentScale.FillBounds, colorFilter = ColorFilter.tint(color(tinta)), modifier = GlanceModifier.fillMaxWidth().height(12.dp))
    }
    Box {
        tramo(1f, R.color.fiao_amarillo)
        if (resumen.vencido > 0) tramo(resumen.vencido / resumen.pendiente.toFloat(), R.color.fiao_acento)
    }
}

private fun pastilla(parte: Float): Bitmap {
    val ancho = 600
    val alto = 28f
    val mapa = createBitmap(ancho, alto.toInt())
    val pincel = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
    Canvas(mapa).drawRoundRect(RectF(0f, 0f, maxOf(alto, ancho * parte), alto), alto / 2, alto / 2, pincel)
    return mapa
}
