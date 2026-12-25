import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
// Poppins va dentro de la web y de la app: no se pide a otro servidor y el teléfono la tiene sin conexión.
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import '@fontsource/poppins/latin-800.css'
import '@/index.css'
import { IS_NATIVE } from '@/native/useIsNative'
import { applyTheme, initialTheme } from '@/lib/theme'

applyTheme(initialTheme())

// Solo en la app Android: activa los estilos móviles antes del primer pintado.
if (IS_NATIVE) {
  document.documentElement.classList.add('is-native', 'is-starting')
  import('@/native/native').then((m) => m.initNative()).catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
