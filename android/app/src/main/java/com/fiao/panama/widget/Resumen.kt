package com.fiao.panama.widget

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import java.util.Locale
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update

/**
 * Lo único que la app comparte con el widget: totales de la tienda, en céntimos, y cuándo se calcularon.
 * Nunca nombres, teléfonos ni deudas de una persona. Es una copia para mirar: aquí no se anota nada.
 */
data class Resumen(
    val pendiente: Long,
    val vencido: Long,
    val sinSubir: Int,
    val calculado: Long,
    val idioma: String,
) {
    /** Con dos días sin abrir la app la cifra ya no orienta: se pide actualizar. */
    fun viejo(ahora: Long) = ahora - calculado > 2 * 24 * 60 * 60 * 1000L

    companion object {
        /** null si algo no cuadra: es preferible no enseñar nada a enseñar una cifra dudosa. */
        fun validar(pendiente: Long?, vencido: Long?, sinSubir: Int?, calculado: Long?, idioma: String?): Resumen? {
            if (pendiente == null || vencido == null || sinSubir == null || calculado == null) return null
            if (pendiente < 0 || vencido < 0 || vencido > pendiente || sinSubir < 0 || calculado <= 0) return null
            return Resumen(pendiente, vencido, sinSubir, calculado, if (idioma == "en") "en" else "es")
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

    private fun cambiar(context: Context, que: SharedPreferences.Editor.() -> Unit) {
        datos(context).edit { que() }
        cambios.update { it + 1 }
    }

    fun leer(context: Context): Resumen? = with(datos(context)) {
        if (!contains("calculado")) return null
        Resumen.validar(getLong("pendiente", -1), getLong("vencido", -1), getInt("sinSubir", -1), getLong("calculado", 0), getString("idioma", "es"))
    }

    /** Devuelve si cambió algo que se vea, para no repintar el widget sin necesidad. */
    fun guardar(context: Context, nuevo: Resumen): Boolean {
        val antes = leer(context)
        cambiar(context) {
            putLong("pendiente", nuevo.pendiente)
            putLong("vencido", nuevo.vencido)
            putInt("sinSubir", nuevo.sinSubir)
            putLong("calculado", nuevo.calculado)
            putString("idioma", nuevo.idioma)
        }
        return antes == null || antes.copy(calculado = nuevo.calculado) != nuevo || nuevo.calculado - antes.calculado > 60_000
    }

    /** Al cerrar sesión no queda ninguna cifra (sí la preferencia de ocultarlas). */
    fun borrar(context: Context) = cambiar(context) {
        remove("pendiente"); remove("vencido"); remove("sinSubir"); remove("calculado"); remove("idioma")
    }

    fun ocultas(context: Context) = datos(context).getBoolean("ocultas", false)
    fun alternarOcultas(context: Context) = cambiar(context) { putBoolean("ocultas", !ocultas(context)) }
}
