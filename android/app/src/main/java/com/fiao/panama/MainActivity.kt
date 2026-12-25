package com.fiao.panama

import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.graphics.drawable.toDrawable
import com.fiao.panama.marca.TemaGuardado
import com.fiao.panama.marca.recursosEn
import com.fiao.panama.puente.FiaoPlugin
import com.getcapacitor.BridgeActivity
import ee.forgr.capacitor.social.login.GoogleProvider
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin
import ee.forgr.capacitor.social.login.SocialLoginPlugin

/**
 * Entrada única de la app y dueña del botón Atrás: las pantallas de React viven aquí, dentro del WebView de Capacitor.
 * Las pantallas nativas (Compose) son actividades que se abren encima y devuelven aquí al cerrarse.
 */
class MainActivity : BridgeActivity(), ModifiedMainActivityForSocialLoginPlugin {

    /** La primera pantalla ya existe: la avisa src/native/MobileShell.jsx. */
    @Volatile
    var lista = false

    override fun onCreate(savedInstanceState: Bundle?) {
        val arranque = installSplashScreen()
        val inicio = SystemClock.uptimeMillis()
        // El logo se queda mientras la app no tenga nada que enseñar; como mínimo, lo que dura su propia animación.
        // El tope solo evita quedarse atascado si el WebView no llega a cargar.
        arranque.setKeepOnScreenCondition {
            val pasado = SystemClock.uptimeMillis() - inicio
            pasado < ANIMACION_MS || (!lista && pasado < TOPE_MS)
        }

        registerPlugin(FiaoPlugin::class.java)
        super.onCreate(savedInstanceState)
        pintarFondo()
        val portada = Portada(this) { bridge?.webView }.apply { poner() }
        arranque.setOnExitAnimationListener {
            it.remove()
            portada.despedir()
        }
        // Arriba siempre hay rojo (o casi negro, en oscuro): iconos claros. Abajo decide el sistema.
        enableEdgeToEdge(statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT))
    }

    /** Lo que asoma detrás de la página (barras, teclado) sigue el tema elegido en FIA'O, no el del teléfono. */
    fun pintarFondo() {
        @Suppress("DEPRECATION")
        val fondo = recursosEn(null, TemaGuardado.oscuro(this)).getColor(R.color.fiao_fondo)
        window.setBackgroundDrawable(fondo.toDrawable())
        bridge?.webView?.setBackgroundColor(fondo)
    }

    @Deprecated("Lo exige @capgo/capacitor-social-login")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        @Suppress("DEPRECATION")
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode in GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN until GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            (bridge?.getPlugin("SocialLogin")?.instance as? SocialLoginPlugin)?.handleGoogleLoginIntent(requestCode, data)
        }
    }

    // Requerido por @capgo/capacitor-social-login.
    override fun IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() = Unit

    private companion object {
        const val TOPE_MS = 8_000L

        /** windowSplashScreenAnimationDuration */
        const val ANIMACION_MS = 520L
    }
}
