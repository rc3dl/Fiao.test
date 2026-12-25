package com.fiao.panama.actualizar

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.IntentCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.fiao.panama.R
import com.fiao.panama.marca.BotonPildora
import com.fiao.panama.marca.Marca
import com.fiao.panama.marca.hoja
import com.fiao.panama.marca.letra
import com.fiao.panama.marca.marcador
import com.fiao.panama.marca.contextoEn
import java.util.Locale

/**
 * Primera pantalla de FIA'O hecha con Compose. Se abre encima del WebView (que sigue vivo debajo) y Atrás vuelve a él.
 * No necesita sesión ni datos de la tienda.
 */
class ActualizarActivity : ComponentActivity() {
    private var puedeInstalar by mutableStateOf(false)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT))
        val anuncio = IntentCompat.getSerializableExtra(intent, ANUNCIO, Anuncio::class.java) ?: return finish()
        val contexto = contextoEn(anuncio.idioma, intent.getBooleanExtra(OSCURO, false))
        val recursos = contexto.resources
        Actualizador.preparar(this, anuncio)

        setContent {
            val paso by Actualizador.paso.collectAsStateWithLifecycle()
            val marca = remember { Marca(recursos) }
            // Las imágenes también siguen el tema elegido en FIA'O, no el del teléfono.
            CompositionLocalProvider(LocalContext provides contexto, LocalResources provides recursos) {
                Pantalla(
                    anuncio, paso, puedeInstalar, marca,
                    texto = { id, valores -> recursos.getString(id, *valores) },
                    descargar = { Actualizador.descargar(this) },
                    cancelar = { Actualizador.cancelar(this) },
                    instalar = { Actualizador.instalar(this) },
                    permiso = { startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName"))) },
                    navegador = { runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(anuncio.url))) } },
                    volver = ::finish,
                )
            }
        }
    }

    override fun onResume() {
        super.onResume()
        puedeInstalar = Actualizador.puedeInstalar(this) // se vuelve de Ajustes con el permiso dado, o no
    }

    companion object {
        private const val ANUNCIO = "anuncio"
        private const val OSCURO = "oscuro"
        fun intent(context: Context, anuncio: Anuncio, oscuro: Boolean): Intent =
            Intent(context, ActualizarActivity::class.java).putExtra(ANUNCIO, anuncio).putExtra(OSCURO, oscuro)
    }
}

private val MENSAJES = mapOf(
    Motivo.RED to R.string.err_red, Motivo.ESPACIO to R.string.err_espacio, Motivo.ARCHIVO to R.string.err_archivo,
    Motivo.HUELLA to R.string.err_huella, Motivo.PAQUETE to R.string.err_paquete, Motivo.FIRMA to R.string.err_firma,
    Motivo.VERSION to R.string.err_version, Motivo.ANDROID to R.string.err_android, Motivo.INSTALAR to R.string.err_instalar,
    Motivo.BLOQUEADA to R.string.err_bloqueada,
)

private fun mb(bytes: Long) = String.format(Locale.US, "%.1f", bytes / 1_048_576.0)

@Composable
private fun Pantalla(
    anuncio: Anuncio, paso: Paso, puedeInstalar: Boolean, marca: Marca, texto: (Int, Array<Any>) -> String,
    descargar: () -> Unit, cancelar: () -> Unit, instalar: () -> Unit, permiso: () -> Unit, navegador: () -> Unit, volver: () -> Unit,
) {
    val t = { id: Int -> texto(id, emptyArray()) }
    Column(
        Modifier.fillMaxSize().background(marca.fondo).verticalScroll(rememberScrollState()).safeDrawingPadding().padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Column(Modifier.widthIn(max = 480.dp).fillMaxWidth().hoja(marca).padding(horizontal = 26.dp, vertical = 30.dp)) {
            Image(painterResource(R.drawable.logo_fiao), contentDescription = "FIA'O", Modifier.height(24.dp))
            BasicText(
                texto(R.string.act_titulo, arrayOf(anuncio.version)),
                Modifier.padding(top = 18.dp).marcador(marca).semantics { heading() },
                style = letra(30, FontWeight.ExtraBold, marca.texto),
            )
            if (anuncio.novedades.isNotEmpty()) {
                BasicText(t(R.string.act_novedades), Modifier.padding(top = 20.dp), style = letra(14, FontWeight.Bold, marca.texto))
                BasicText(anuncio.novedades, Modifier.padding(top = 4.dp), style = letra(15, FontWeight.Medium, marca.suave))
            }
            BasicText(t(R.string.act_datos), Modifier.padding(top = 16.dp), style = letra(14, FontWeight.Medium, marca.suave))

            // Con Inicio la línea de estado está vacía: 13 + 1 + 12 dejan los mismos 26 dp.
            Column(Modifier.padding(top = if (paso is Paso.Inicio) 13.dp else 26.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Estado(paso, marca, t)
                when (paso) {
                    is Paso.Inicio -> BotonPildora(t(if (paso.parcial > 0) R.string.act_seguir else R.string.act_descargar), marca, onClick = descargar)
                    is Paso.Descargando -> {
                        Avance(paso, marca)
                        BotonPildora(t(R.string.act_cancelar), marca, principal = false, onClick = cancelar)
                    }
                    Paso.Comprobando, Paso.Instalando -> Unit
                    Paso.Lista -> {
                        BasicText(t(if (puedeInstalar) R.string.act_confirma else R.string.act_permiso), style = letra(14, FontWeight.Medium, marca.suave))
                        if (puedeInstalar) BotonPildora(t(R.string.act_instalar), marca, onClick = instalar)
                        else BotonPildora(t(R.string.act_dar_permiso), marca, onClick = permiso)
                    }
                    is Paso.Fallo -> {
                        BotonPildora(t(R.string.act_reintentar), marca, onClick = descargar)
                        // Un archivo que no es de FIA'O no se ofrece por otro camino.
                        if (paso.motivo == Motivo.RED || paso.motivo == Motivo.INSTALAR || paso.motivo == Motivo.BLOQUEADA) {
                            BotonPildora(t(R.string.act_navegador), marca, principal = false, onClick = navegador)
                        }
                    }
                }
                if (paso !is Paso.Descargando && paso != Paso.Instalando) {
                    BotonPildora(t(if (anuncio.obligatoria) R.string.act_volver else R.string.act_luego), marca, principal = false, onClick = volver)
                }
            }
        }
    }
}

/**
 * La única región que TalkBack anuncia. Es siempre el mismo nodo y solo cambia al cambiar de paso, así que el
 * porcentaje de la descarga no se lee una y otra vez.
 */
@Composable
private fun Estado(paso: Paso, marca: Marca, t: (Int) -> String) {
    val (mensaje, color) = when (paso) {
        is Paso.Inicio -> null to marca.texto
        is Paso.Descargando -> R.string.act_descargando to marca.texto
        Paso.Comprobando -> R.string.act_comprobando to marca.texto
        Paso.Lista -> R.string.act_lista to marca.ok
        Paso.Instalando -> R.string.act_instalando to marca.texto
        is Paso.Fallo -> MENSAJES.getValue(paso.motivo) to marca.acento
    }
    BasicText(
        mensaje?.let(t).orEmpty(),
        Modifier.fillMaxWidth().then(if (mensaje == null) Modifier.height(1.dp) else Modifier).semantics { liveRegion = LiveRegionMode.Polite },
        style = letra(15, FontWeight.Bold, color),
    )
}

@Composable
private fun Avance(paso: Paso.Descargando, marca: Marca) {
    val parte = if (paso.total > 0) (paso.leido.toFloat() / paso.total).coerceIn(0f, 1f) else 0f
    val visto by animateFloatAsState(parte, label = "avance")
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BasicText(
            if (paso.total > 0) "${mb(paso.leido)} / ${mb(paso.total)} MB" else "${mb(paso.leido)} MB",
            style = letra(15, FontWeight.Bold, marca.texto).copy(fontFeatureSettings = "tnum"),
        )
        Box(
            Modifier.fillMaxWidth().height(14.dp).clip(CircleShape).background(marca.puntada)
                .semantics { progressBarRangeInfo = if (paso.total > 0) ProgressBarRangeInfo(parte, 0f..1f) else ProgressBarRangeInfo.Indeterminate }
                .drawBehind { drawRoundRect(marca.amarillo, size = Size(size.width * visto, size.height), cornerRadius = CornerRadius(size.height / 2)) },
        )
    }
}
