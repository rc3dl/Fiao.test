package com.fiao.panama.marca

import android.content.res.Resources
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.fiao.panama.R

/**
 * La identidad de FIA'O para las pantallas hechas con Compose: página roja, hoja crema con puntada, amarillo para actuar.
 * Los colores salen de values/fiao_colors.xml, que repite los de src/index.css. No se usa Material: la marca ya tiene sus formas.
 */
@Immutable
class Marca(res: Resources) {
    @Suppress("DEPRECATION")
    private val leer = { id: Int -> Color(res.getColor(id)) }
    val fondo = leer(R.color.fiao_fondo)
    val hoja = leer(R.color.fiao_hoja)
    val blanco = leer(R.color.fiao_blanco)
    val texto = leer(R.color.fiao_texto)
    val suave = leer(R.color.fiao_texto_suave)
    val acento = leer(R.color.fiao_acento)
    val amarillo = leer(R.color.fiao_amarillo)
    val sobreAmarillo = leer(R.color.fiao_sobre_amarillo)
    val puntada = leer(R.color.fiao_puntada)
    val ok = leer(R.color.fiao_ok)
}

val Poppins = FontFamily(
    Font(R.font.poppins_media, FontWeight.Medium),
    Font(R.font.poppins_negrita, FontWeight.Bold),
    Font(R.font.poppins_gruesa, FontWeight.ExtraBold),
)

fun letra(tamano: Int, peso: FontWeight, color: Color) =
    TextStyle(fontFamily = Poppins, fontSize = tamano.sp, lineHeight = (tamano * 1.4f).sp, fontWeight = peso, color = color)

/** Hoja crema con puntada (.fiao-stitch). */
fun Modifier.hoja(marca: Marca): Modifier = this
    .clip(RoundedCornerShape(28.dp))
    .background(marca.hoja)
    .drawBehind {
        val margen = 8.dp.toPx()
        drawRoundRect(
            marca.puntada, topLeft = Offset(margen, margen), size = Size(size.width - margen * 2, size.height - margen * 2),
            cornerRadius = CornerRadius(20.dp.toPx()),
            style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(7.dp.toPx(), 6.dp.toPx()))),
        )
    }

/** Marcador bajo el dato principal de la pantalla, como .fiao-marker. En oscuro es una línea fina: la letra es clara y no debe pisar el amarillo. */
fun Modifier.marcador(marca: Marca): Modifier = drawBehind {
    val oscuro = marca.texto.luminance() > 0.5f
    val (desde, alto) = if (oscuro) 0.82f to 0.07f else 0.56f to 0.34f
    drawRoundRect(marca.amarillo.copy(alpha = if (oscuro) 1f else 0.75f), topLeft = Offset(-4.dp.toPx(), size.height * desde), size = Size(size.width + 8.dp.toPx(), size.height * alto), cornerRadius = CornerRadius(3.dp.toPx()))
}

@Composable
fun BotonPildora(texto: String, marca: Marca, modifier: Modifier = Modifier, principal: Boolean = true, onClick: () -> Unit) {
    val toque = remember { MutableInteractionSource() }
    val pulsado by toque.collectIsPressedAsState()
    val escala by animateFloatAsState(if (pulsado) 0.97f else 1f, label = "pulsar")
    Box(
        modifier
            .fillMaxWidth()
            .graphicsLayer { scaleX = escala; scaleY = escala }
            .clip(CircleShape)
            .background(if (principal) marca.amarillo else marca.hoja)
            .then(if (principal) Modifier else Modifier.border(1.5.dp, marca.suave, CircleShape))
            .clickable(toque, indication = null, role = Role.Button, onClick = onClick)
            .defaultMinSize(minHeight = 54.dp)
            .padding(horizontal = 20.dp, vertical = 12.dp),
        contentAlignment = Alignment.Center,
    ) {
        BasicText(texto, style = letra(16, FontWeight.Bold, if (principal) marca.sobreAmarillo else marca.texto).copy(textAlign = TextAlign.Center))
    }
}
