package com.fiao.panama.marca

import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import java.util.Locale

/** Textos y colores según lo elegido dentro de FIA'O, que puede no coincidir con el idioma o el tema del teléfono. */
fun Context.contextoEn(idioma: String?, oscuro: Boolean? = null): Context {
    val config = Configuration(resources.configuration)
    if (idioma == "es" || idioma == "en") config.setLocale(Locale.forLanguageTag(idioma))
    if (oscuro != null) {
        val noche = if (oscuro) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO
        config.uiMode = (config.uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or noche
    }
    return createConfigurationContext(config)
}

fun Context.recursosEn(idioma: String?, oscuro: Boolean? = null): Resources = contextoEn(idioma, oscuro).resources

fun localeDe(idioma: String?): Locale = if (idioma == "en") Locale.forLanguageTag("en-PA") else Locale.forLanguageTag("es-PA")
