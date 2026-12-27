package com.fiao.panama.widget

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update

/**
 * Lo único que la app comparte con los widgets: totales y recuentos de la tienda, en céntimos, y cuándo se calcularon.
 * Nunca nombres ni teléfonos; con un solo cliente, el total es lo que debe, y por eso se puede ocultar. Es una copia para mirar: aquí no se anota nada.
 */
data class Resumen(
    val pendiente: Long,
    val vencido: Long,
    val sinSubir: Int,
    val calculado: Long,
    val idioma: String,
    /** null si la app todavía no lo mandó o no cuadra: los widgets que lo usan piden abrirla. */
    val dia: Dia? = null,
) {
    /** Con dos días sin abrir la app la cifra ya no orienta: se pide actualizar. */
    fun viejo(ahora: Long) = ahora - calculado > 2 * 24 * 60 * 60 * 1000L

    companion object {
        /** null si algo no cuadra: es preferible no enseñar nada a enseñar una cifra dudosa. */
        fun validar(pendiente: Long?, vencido: Long?, sinSubir: Int?, calculado: Long?, idioma: String?, dia: Dia? = null): Resumen? {
            if (pendiente == null || vencido == null || sinSubir == null || calculado == null) return null
            if (pendiente < 0 || vencido < 0 || vencido > pendiente || sinSubir < 0 || calculado <= 0) return null
            val delDia = dia?.takeIf { it.cuadra(pendiente, vencido) }
            val idiomaValidado = when (idioma) {
                "en", "zh-Hans", "zh-Hant-TW" -> idioma
                else -> "es"
            }
            return Resumen(pendiente, vencido, sinSubir, calculado, idiomaValidado, delDia)
        }
    }
}

/** Lo que cambia cada día. Lleva su fecha (AAAA-MM-DD, en Panamá): el widget puede seguir a la vista al día siguiente. */
data class Dia(val fecha: String, val atrasados: Int, val vence: Long, val vencen: Int, val cobrado: Long, val fiado: Long) {
    /** Falso desde medianoche: lo que "vencía ese día" ya no es lo que vence. */
    fun esHoy(ahora: Long) = fecha == calendario().format(Date(ahora))

    fun cuadra(pendiente: Long, vencido: Long) = fechaReal(fecha) && atrasados >= 0 && vencen >= 0 && vence >= 0 && cobrado >= 0 && fiado >= 0 &&
        vence <= pendiente - vencido && (atrasados == 0) == (vencido == 0L) && (vencen == 0) == (vence == 0L)

    companion object {
        private fun calendario() = SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { timeZone = TimeZone.getTimeZone("America/Panama"); isLenient = false }
        private fun fechaReal(fecha: String) = runCatching { calendario().run { format(parse(fecha)!!) == fecha } }.getOrDefault(false)

        fun de(fecha: String?, atrasados: Int?, vence: Long?, vencen: Int?, cobrado: Long?, fiado: Long?): Dia? {
            if (fecha == null || atrasados == null || vence == null || vencen == null || cobrado == null || fiado == null) return null
            return Dia(fecha, atrasados, vence, vencen, cobrado, fiado)
        }
    }
}

/** Céntimos a "B/. 1,234.50", igual que money() en src/lib/credit.js. */
fun balboas(centimos: Long): String = String.format(Locale.US, "B/. %,d.%02d", centimos / 100, centimos % 100)

/** Preferencias privadas de la app (allowBackup=false: no salen del teléfono). */
object ResumenGuardado {
    private fun datos(context: Context) = context.getSharedPreferences("fiao_widget", Context.MODE_PRIVATE)

    /**
     * Sube con cada cambio. Glance mantiene viva la sesión del widget unos segundos y en ese rato no vuelve a leer desde
     * el principio: sin observar esto, el segundo de dos cambios seguidos no se vería ("1 sin subir" cuando ya subió).
     */
    val cambios = MutableStateFlow(0)

    private fun cambiar(context: Context, yaMismo: Boolean = false, que: SharedPreferences.Editor.() -> Unit) {
        datos(context).edit(commit = yaMismo) { que() }
        cambios.update { it + 1 }
    }

    fun leer(context: Context): Resumen? = with(datos(context)) {
        if (!contains("calculado")) return null
        Resumen.validar(getLong("pendiente", -1), getLong("vencido", -1), getInt("sinSubir", -1), getLong("calculado", 0), getString("idioma", "es"),
            Dia.de(getString("dia", null), getInt("atrasados", -1), getLong("vence", -1), getInt("vencen", -1), getLong("cobrado", -1), getLong("fiado", -1)))
    }

    /** Devuelve si cambió algo que se vea, para no repintar los widgets sin necesidad. */
    fun guardar(context: Context, nuevo: Resumen): Boolean {
        val antes = leer(context)
        cambiar(context) {
            putLong("pendiente", nuevo.pendiente)
            putLong("vencido", nuevo.vencido)
            putInt("sinSubir", nuevo.sinSubir)
            putLong("calculado", nuevo.calculado)
            putString("idioma", nuevo.idioma)
            DEL_DIA.forEach { remove(it) }
            nuevo.dia?.let {
                putString("dia", it.fecha)
                putInt("atrasados", it.atrasados)
                putLong("vence", it.vence)
                putInt("vencen", it.vencen)
                putLong("cobrado", it.cobrado)
                putLong("fiado", it.fiado)
            }
        }
        return antes == null || antes.copy(calculado = nuevo.calculado) != nuevo || nuevo.calculado - antes.calculado > 60_000
    }

    /** Al cerrar sesión no queda ninguna cifra (sí la preferencia de ocultarlas). */
    /** Se escribe en el acto: si Android mata la app justo después de cerrar sesión, no puede quedar nada. */
    fun borrar(context: Context) {
        val tapadas = ocultas(context)
        cambiar(context, yaMismo = true) { clear(); putBoolean("ocultas", tapadas) }
    }

    /** ¿Hay algo guardado, aunque no cuadre? */
    fun hayDatos(context: Context) = datos(context).all.keys.any { it != "ocultas" }

    private val DEL_DIA = listOf("dia", "atrasados", "vence", "vencen", "cobrado", "fiado")

    fun ocultas(context: Context) = datos(context).getBoolean("ocultas", false)
    fun alternarOcultas(context: Context) = cambiar(context) { putBoolean("ocultas", !ocultas(context)) }
}
