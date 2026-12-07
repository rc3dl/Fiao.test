# Capturas aproximadas (original y preview)

**No son capturas del build real.** Se generaron sin red, sin `npm ci` y sin Supabase, así que:

- El CSS se compiló con Tailwind v4 (el proyecto usa v3) y las capas CSS se aplanaron para imitar a v3.
- Las librerías (react-router, react-query, lucide-react, Radix, Recharts, Capacitor, Supabase) se sustituyeron por piezas mínimas:
  los iconos aparecen como cuadrados y los gráficos de Informes salen vacíos.
- Los datos son de demostración inventados, no de ninguna cuenta real.
- Los componentes nativos (`MobileShell`, dock, sincronización, actualizador) no se renderizan.

Sirven para comparar composición, jerarquía y desbordes en los mismos viewports, **no** como prueba de fidelidad pixel a pixel.
Las capturas reales (landing, login, dashboard, clientes, fiados, productos, informes y perfil en 360, 390, 768, 1024, 1280, 1440 y 1920 px)
siguen **pendientes**: ver `docs/QA-report.md` para el procedimiento.

Nombre de archivo: `original-<pantalla>-<viewport>.webp` y `preview-<pantalla>-<viewport>.webp`.
Viewports: escritorio 1440×900, móvil 390×844, y para el dashboard además 768×1024, 1024×768 y 1920×1080 y el modo oscuro.
