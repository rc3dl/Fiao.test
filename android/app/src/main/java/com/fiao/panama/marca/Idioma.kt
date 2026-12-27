package com.fiao.panama.marca

import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import java.util.Locale

/** Textos y colores según lo elegido dentro de FIA'O, que puede no coincidir con el idioma o el tema del teléfono. */
fun Context.contextoEn(idioma: String?, oscuro: Boolean? = null): Context {
    val config = Configuration(resources.configuration)
    localeTag(idioma)?.let { config.setLocale(Locale.forLanguageTag(it)) }
    if (oscuro != null) {
        val noche = if (oscuro) Configuration.UI_MODE_NIGHT_YES else Configuration.UI_MODE_NIGHT_NO
        config.uiMode = (config.uiMode and Configuration.UI_MODE_NIGHT_MASK.inv()) or noche
    }
    return createConfigurationContext(config)
}

fun Context.recursosEn(idioma: String?, oscuro: Boolean? = null): Resources = contextoEn(idioma, oscuro).resources

private fun localeTag(idioma: String?): String? = when (idioma) {
    "es" -> "es-PA"
    "en" -> "en-PA"
    "zh-Hans" -> "zh-CN"
    "zh-Hant-TW" -> "zh-TW"
    else -> null
}

/** Locale para fechas y cantidades dentro de FIA'O, sin depender del idioma por defecto del teléfono. */
fun localeDe(idioma: String?): Locale = Locale.forLanguageTag(localeTag(idioma) ?: "es-PA")
