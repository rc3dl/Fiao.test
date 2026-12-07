# Registro de cambios de la preview de remodelación

Formato de `AGENTS.md`: requisito, archivos tocados, verificación y pendientes. La revisión estática y las pruebas reales se distinguen en `docs/QA-report.md`.

**Requisito.** Prompt Maestro de Remodelación Integral de FIA'O v1.1 (4 de diciembre de 2026): rediseñar identidad, sitio público, espacio autenticado de escritorio y pantallas,
en una copia aislada, sin tocar producción, datos, reglas financieras, autenticación ni la app Android.

## Archivos nuevos

| Archivo | Qué es |
|---|---|
| `src/styles/fiao-system.css` | Tokens semánticos (claro y oscuro), puente con los tokens heredados solo en la web, tipografía, foco, botones, insignias, shell, capa "workspace", sitio público y demostración |
| `src/components/shell/WebShell.jsx` | Shell web autenticado: barra lateral, cabecera de contexto, cajón móvil, rail con tooltips |
| `src/components/shell/navModel.js` | Secciones principal y secundaria (mismas rutas) |
| `src/components/shell/ShellContext.js` | Indica a `Navbar` y `Footer` que están dentro del shell |
| `src/components/brand/BrandLogo.jsx` | Logotipo con altura mínima y sin deformación (usa los archivos originales) |
| `src/components/brand/BrandPhoto.jsx` y `src/lib/brandPhotos.js` | Foto de marca con tamaño reservado, carga diferida, alt tomado del registro y alternativa si falta el archivo |
| `src/components/marketing/DesktopDemo.jsx` | Maqueta fiel del inicio de la web con datos de demostración |
| `tests/preview-contracts.test.mjs` | 8 pruebas: rutas, menú, tutorial, aislamiento de Android, sin imágenes de terceros, claves de traducción, tokens y contraste |
| `scripts/contrast-check.mjs` | Contraste WCAG de todos los pares de tokens (sin dependencias) |
| `docs/*` | Mapa de referencias, hoja de marca, inventario de imágenes, mapa de navegación, auditoría UX, matriz de Metrolist, QA, integración y capturas aproximadas |

## Archivos modificados (20)

| Archivo | Cambio |
|---|---|
| `src/main.jsx` | Una línea: importa `fiao-system.css` |
| `src/App.jsx` | Layout route que monta `WebShell` en la web y deja pasar (`Outlet`) en Android. Rutas, guards y `ProfileGate` sin cambios |
| `src/components/Navbar.jsx` | Solo encabezado público (4 anclas, idioma, Iniciar sesión, CTA). No dibuja nada dentro del shell ni en Android |
| `src/components/Footer.jsx` | Pie público plano; no se muestra dentro del shell ni en Android |
| `src/components/PhoneMockup.jsx` | Datos coherentes en B/., claves de traducción reales, sin imagen de terceros; reproduce `MobileDashboard` |
| `src/components/AuthLayout.jsx` | Solo la rama web: sin círculos ni destellos, sin iconos junto a cada frase, título a la izquierda, `BrandLogo`. La rama nativa no cambia |
| `src/components/LegalPageLayout.jsx` | Misma identidad; avisos con tokens (también en modo oscuro) |
| `src/pages/Home.jsx` | Siete secciones; consulta de releases idéntica a la original |
| `src/pages/Dashboard.jsx` | Solo el JSX web: franja de cuatro cifras, "A quién cobrar" y "Actividad reciente" en columnas, aviso de poco stock como fila, accesos rápidos. Consultas y rama Android sin cambios |
| `src/pages/Clients.jsx`, `Credit.jsx`, `Reports.jsx`, `Profile.jsx`, `Contact.jsx` | Texto sobre la página con `on-page` (blanco en Android, texto oscuro en la web), borde de tarjeta con token, importes a la derecha |
| `src/pages/Products.jsx` | Tabla de inventario en escritorio con los mismos manejadores; Android conserva su cuadrícula. Pestañas traducidas |
| `src/pages/Setup.jsx` | Panel con clase `fx-panel` (borde en la web; Android conserva su sombra) |
| `src/pages/PageNotFound.jsx` | Misma identidad |
| `src/lib/translations.js` | Claves de navegación nuevas (es y en), `PRICE`, `STOCK`, `purchase`; dos valores corregidos ("producto está", "productos están") |
| `README.md`, `AGENTS.md` | Aviso de PREVIEW, carpetas nuevas y regla de fotografías |

## Preservado (comprobado byte a byte, 124 archivos)

`src/lib/credit.js`, `reports.js`, `businessDate.js`; todo `src/api/`, `src/offline/`, `src/native/` y `src/contexts/`; `supabase/`, `android/`, `.github/`, `public/` (incluidos los logotipos originales),
`index.html`, `vite.config.js`, `capacitor.config.ts`, `package.json`, `package-lock.json`, `tailwind.config.js`, `eslint.config.js`, `jsconfig.json`, `src/index.css` y los dos tests existentes de contratos.
**No hay dependencias nuevas.**

## Efectos en Android

Ninguna pantalla nativa se modificó. Diferencias mínimas de las páginas compartidas:

- `Credit`, `Reports` y `Profile`: la tarjeta lleva un borde de 1 px transparente (invisible; añade 1 px de tamaño).
- Textos: dos valores del diccionario ("producto está" y "productos están"), la clave `purchase` y las pestañas de Productos ahora se traducen.
- `text-white` pasó a `on-page` (mismo blanco) y `text-white/90` y `/70` a `on-page` con `opacity-90` y `opacity-70` (mismo resultado visual).

## Decisiones y supuestos

1. **Sin fotografías.** No hubo red ni se permite generar imágenes. La landing funciona con y sin foto (`docs/brand-assets.md`).
2. **Shell por capa CSS.** Los colores de las páginas existentes se reasignan con tokens y un conjunto acotado de reglas `.fx-shell main ...`. Es una capa de transición: al integrar conviene llevar esas reglas a los componentes.
3. **Umbrales del shell**: 1024 px (rail) y 1280 px (completo). El de 1024 coincide con `DESKTOP_MIN_WIDTH` del tutorial, para que sus pasos de escritorio y móvil sigan apuntando a elementos visibles.
4. **Ayuda y Configuración** en el pie lateral (el PDF lo pide; Atlassian las pondría arriba).
5. **Pestaña activa amarilla**, porque el tutorial la describe así.
6. **Mapa demostrativo** detrás de un botón, con carga diferida; su código no se tocó.
7. **Cuatro pasos** en "Cómo funciona" (se conservaron los textos existentes en vez de reducirlos a tres).

## Limitaciones conocidas

- No se ejecutaron `npm run lint`, `typecheck` ni `build` (sin red ni `node_modules`). Ver `docs/QA-report.md`.
- No hay capturas del build real; las de `docs/qa/approx-render/` son aproximadas.
- Contorno de 3:1 en campos solo dentro del espacio de trabajo; los campos de Setup y de las páginas públicas conservan el borde crema.
- `--text-faint` en Android sigue por debajo de AA (no se tocó).
