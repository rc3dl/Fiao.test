package com.fiao.panama

import android.annotation.SuppressLint
import android.graphics.Canvas
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

/**
 * El mismo logo que deja el arranque del sistema, ya quieto. Mientras Android enseña el suyo, el WebView no dibuja: al
 * quitarlo se veía la página en blanco. Esta portada toma el relevo sin que se note y se desvanece con la página ya pintada.
 */
@SuppressLint("ViewConstructor")
class Portada(private val pantalla: AppCompatActivity, private val web: () -> WebView?) : View(pantalla) {
    private val logo = ContextCompat.getDrawable(pantalla, R.drawable.arranque)
    private val sitio = IntArray(2)
    private var dibujada = false
    private var avisada = false
    private var despedida = false

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        // Por encima de la copia que Android entrega al soltar su logo: un cuadro sale sin icono y otro lo mueve de sitio.
        translationZ = 100f
        outlineProvider = null
        setBackgroundColor(ContextCompat.getColor(pantalla, R.color.fiao_rojo))
    }

    /**
     * Con un WebView anterior al 140, Capacitor mete márgenes en la ventana y la copia del logo que entrega Android sale
     * unos píxeles más abajo que el original. Se corrige antes de que se dibuje.
     */
    fun poner() {
        val ventana = pantalla.window.decorView as ViewGroup
        ventana.addView(this, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        ventana.setOnHierarchyChangeListener(object : ViewGroup.OnHierarchyChangeListener {
            override fun onChildViewAdded(padre: View, hija: View) {
                if (hija.javaClass.name != "android.window.SplashScreenView") return
                val centrar = {
                    hija.translationX = (ventana.paddingRight - ventana.paddingLeft) / 2f
                    hija.translationY = (ventana.paddingBottom - ventana.paddingTop) / 2f
                }
                centrar()
                hija.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> centrar() }
            }

            override fun onChildViewRemoved(padre: View, hija: View) = Unit
        })
    }

    /** El centro es el de la ventana entera, como en el arranque del sistema, aunque las barras encojan esta vista. */
    override fun onDraw(canvas: Canvas) {
        if (!dibujada) {
            dibujada = true
            // Al recrearse la pantalla (tamaño de letra, idioma…) Android no enseña su logo ni avisa de que lo quitó.
            postDelayed(::despedir, SIN_AVISO_MS)
        }
        val dibujo = logo ?: return
        getLocationInWindow(sitio)
        val x = (rootView.width - dibujo.intrinsicWidth) / 2 - sitio[0]
        val y = (rootView.height - dibujo.intrinsicHeight) / 2 - sitio[1]
        dibujo.setBounds(x, y, x + dibujo.intrinsicWidth, y + dibujo.intrinsicHeight)
        dibujo.draw(canvas)
    }

    /** Se llama cuando el sistema ya quitó su logo. Si el WebView no contesta, se va igualmente. */
    fun despedir() {
        if (avisada) return
        avisada = true
        postDelayed(::desvanecer, ESPERA_MS)
        web()?.postVisualStateCallback(0, object : WebView.VisualStateCallback() {
            override fun onComplete(requestId: Long) {
                // El contenido entra en el siguiente dibujo: un cuadro para dibujarlo y otro para que se vea.
                postOnAnimation { postOnAnimation(::desvanecer) }
            }
        })
    }

    private fun desvanecer() {
        if (despedida) return
        despedida = true
        animate().alpha(0f).setDuration(DESVANECER_MS).withEndAction { (parent as? ViewGroup)?.removeView(this) }.start()
    }

    private companion object {
        const val SIN_AVISO_MS = 600L
        const val ESPERA_MS = 1_500L
        const val DESVANECER_MS = 200L
    }
}
