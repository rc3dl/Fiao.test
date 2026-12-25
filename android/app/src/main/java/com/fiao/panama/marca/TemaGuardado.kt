package com.fiao.panama.marca

import android.content.Context
import androidx.core.content.edit

/** El tema elegido dentro de FIA'O. Lo avisa la página (src/native/bridge.js) y se usa antes de que ella cargue. */
object TemaGuardado {
    private fun datos(context: Context) = context.getSharedPreferences("fiao_tema", Context.MODE_PRIVATE)

    /** null: todavía no se sabe, vale el del teléfono. */
    fun oscuro(context: Context): Boolean? = with(datos(context)) { if (contains("oscuro")) getBoolean("oscuro", false) else null }

    fun guardar(context: Context, oscuro: Boolean) = datos(context).edit { putBoolean("oscuro", oscuro) }
}
