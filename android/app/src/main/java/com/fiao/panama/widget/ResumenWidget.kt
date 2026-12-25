package com.fiao.panama.widget

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.text.format.DateFormat
import androidx.compose.runtime.Composable
import androidx.core.graphics.createBitmap
import androidx.core.net.toUri
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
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

/** Tamaños: una línea, tarjeta pequeña, tarjeta con botones y tarjeta alta con la barra de lo vencido. */
private val LINEA = DpSize(120.dp, 50.dp)
private val PEQUENO = DpSize(120.dp, 110.dp)
private val MEDIANO = DpSize(250.dp, 110.dp)
private val ALTO = DpSize(250.dp, 180.dp)

class ResumenWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(LINEA, PEQUENO, MEDIANO, ALTO))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        provideContent {
            val cambios by ResumenGuardado.cambios.collectAsState()
            val (resumen, ocultas) = remember(cambios) { ResumenGuardado.leer(context) to ResumenGuardado.ocultas(context) }
            GlanceTheme { Tarjeta(resumen, ocultas) }
        }
    }
}

class ResumenWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = ResumenWidget()
}

/** El ojo: quien tiene el teléfono en el mostrador puede tapar las cifras sin entrar a la app. */
class AlternarCifras : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        ResumenGuardado.alternarOcultas(context)
        ResumenWidget().update(context, glanceId)
    }
}

/** Solo abre una pantalla; el fiado o el pago se escribe y se confirma dentro de la app. */
private fun abrir(context: Context, destino: String) =
    actionStartActivity(
        Intent(Intent.ACTION_VIEW, "com.fiao.panama://app/$destino".toUri(), context, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )

/** El color de día y el de noche viajan juntos: el lanzador elige sin tener que volver a dibujar el widget. */
@Composable
private fun color(id: Int): ColorProvider {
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
    val ancho = size.width >= MEDIANO.width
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
        // Los tamaños sin pie no tienen dónde decir de cuándo es la cifra: si ya es vieja, lo dice el título.
        val sinPie = linea || (ancho && !alto)
        val vieja = sinPie && resumen.viejo(System.currentTimeMillis())
        val titulo = if (vieja) textos.getString(R.string.w_debian, fecha(resumen, "dMMM")) else textos.getString(if (nadie) R.string.w_nadie else R.string.w_te_deben)
        val cifra = if (ocultas) "B/. ••••" else balboas(resumen.pendiente)
        // Una cifra larga baja de tamaño antes que cortarse.
        val cuerpo = when {
            linea -> 18.sp
            ancho -> if (cifra.length > 13) 26.sp else 31.sp
            else -> if (cifra.length > 12) 15.sp else if (cifra.length > 10) 18.sp else 21.sp
        }

        // En el ancho, el ojo va al lado de la cifra. En el estrecho, sobre ella: así la cifra tiene todo el ancho.
        Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Column(GlanceModifier.defaultWeight()) {
                Text(titulo, style = TextStyle(color(if (vieja) R.color.fiao_acento else R.color.fiao_texto_suave), if (linea) 11.sp else 13.sp, FontWeight.Medium), maxLines = 1)
                if (linea || ancho) Text(cifra, style = TextStyle(color(R.color.fiao_texto), cuerpo, FontWeight.Bold), maxLines = 1)
            }
            if (!linea) {
                val nombre = textos.getString(if (ocultas) R.string.w_mostrar else R.string.w_ocultar)
                val toque = if (ancho) GlanceModifier.size(48.dp) else GlanceModifier.width(48.dp).height(36.dp)
                Box(toque.clickable(actionRunCallback<AlternarCifras>()).semantics { contentDescription = nombre }, contentAlignment = if (ancho) Alignment.Center else Alignment.CenterEnd) {
                    Image(ImageProvider(if (ocultas) R.drawable.ic_ojo_cerrado else R.drawable.ic_ojo), contentDescription = null, modifier = GlanceModifier.size(22.dp))
                }
            }
        }
        if (!linea && !ancho) Text(cifra, style = TextStyle(color(R.color.fiao_texto), cuerpo, FontWeight.Bold), maxLines = 1)

        if (linea) return@Column

        if (alto && !nadie && !ocultas) {
            Spacer(GlanceModifier.height(8.dp))
            Barra(resumen)
            Spacer(GlanceModifier.height(6.dp))
        }
        if (!nadie && !ocultas && (alto || !ancho)) {
            val vencido = if (resumen.vencido > 0) textos.getString(R.string.w_vencido, balboas(resumen.vencido)) else textos.getString(R.string.w_a_tiempo)
            Text(vencido, style = TextStyle(color(if (resumen.vencido > 0) R.color.fiao_acento else R.color.fiao_ok), 13.sp, FontWeight.Medium), maxLines = 1)
        }
        if (!sinPie) Text(pie(context, resumen), style = TextStyle(color(R.color.fiao_texto_suave), 11.sp), maxLines = 2)

        if (ancho) {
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
private fun Boton(texto: String, fondo: Int, tinta: Int, destino: String, modifier: GlanceModifier) {
    Box(
        modifier.height(48.dp).background(ImageProvider(fondo), ContentScale.FillBounds).clickable(abrir(LocalContext.current, destino)),
        contentAlignment = Alignment.Center,
    ) { Text(texto, style = TextStyle(color(tinta), 14.sp, FontWeight.Bold), maxLines = 1) }
}

/** "Al 24 dic, 5:40 p. m. · 2 sin subir": la cifra es una foto y siempre dice de cuándo, con el día: el widget puede seguir a la vista al día siguiente. */
private fun pie(context: Context, resumen: Resumen): String {
    val textos = context.recursosEn(resumen.idioma)
    if (resumen.viejo(System.currentTimeMillis())) return textos.getString(R.string.w_viejo)
    val partes = mutableListOf(textos.getString(R.string.w_al, fecha(resumen, "dMMM hmm a")))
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
