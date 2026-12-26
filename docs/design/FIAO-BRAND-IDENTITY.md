# FIA'O — Manual de identidad visual

**Estado: dirección visual A — «Libreta viva» aprobada por el usuario el 25 de diciembre de 2026.** Este documento sigue siendo una referencia técnica basada en el código; sus medidas observadas, contrastes y variantes no equivalen a un manual de marca externo aprobado en cada detalle.

No es un rebranding ni un trabajo de un especialista en marca. Recoge lo que hay en el código para que se pueda diseñar sin inventar la identidad otra vez.

- Fecha: 24 de diciembre de 2026.
- Referencia: el commit que añade este archivo, sobre `38a5eec`.
- Antes de tocar interfaz, estilos, recursos o componentes, lee este documento.
- Si el usuario aprueba un manual externo, ese pasa a mandar y este se actualiza.
- Si este documento y el código no coinciden, revisa el código y corrige el documento.

Etiquetas usadas:

| Etiqueta | Significa |
|---|---|
| **Histórico** | Rasgo anterior que se pidió conservar o que consta en el historial |
| **Implementado** | Está en el código. No significa aprobado |
| **Propuesta** | Idea que falta validar |
| **Pendiente** | No definido. Se indica quién decide |

---

## 1. Esencia, público y contexto

### Dirección visual aprobada

**A — «Libreta viva».** Evolución progresiva de la identidad FIA'O que ya existe; no es un rebranding ni permiso para reconstruir el producto con una plantilla SaaS. Conservar la personalidad comercial y cercana del rojo, amarillo, crema, carbón, Poppins, tarjetas, píldoras, puntada, resaltador y modo oscuro cálido. Buscar una experiencia más pulida, profesional, cálida y consistente entre web y Android, sin llenar todas las pantallas de efectos.

**Límites aprobados:** no usar una O amarilla aislada como icono independiente; conservar el logotipo FIA'O completo y su O como parte del wordmark. Evitar el motivo de toldo/awning de tienda detectado en la investigación de la otra aplicación «Fiao: ventas y fiados». No añadir adornos, efectos ni recursos solo por tendencia.


| Dato | Valor | Origen |
|---|---|---|
| Producto | Libreta digital de fiado: clientes, fiados, pagos, inventario e informes | `README.md` |
| Público | Pequeños comercios de Panamá que venden fiado | `README.md` |
| Plataformas | Web y app Android (mismo código React, más algo de Kotlin) | `AGENTS.md` |
| Idiomas y moneda | Español (por defecto) e inglés; balboas (B/.) | `src/lib/translations.js` |
| Cobro | La app registra pagos; no cobra en línea | Decisión histórica del proyecto |
| Lema en la app | «Tu libreta de fiados, ahora digital.» | `src/components/AuthLayout.jsx` (versión Android) |
| Lema en la portada | «La libreta de fiados de tu negocio, en el teléfono y en la computadora.» | `src/pages/Home.jsx` |
| Misión, valores, personalidad, posicionamiento, promesa | **Pendiente**. Decide el usuario | — |
| Perfil detallado del comerciante (edad, uso, contexto) | **Pendiente**. Hace falta investigar con comerciantes | — |

**Hipótesis sin comprobar:** se usa en el mostrador, con prisa y en un teléfono. El widget permite tapar las cifras pensando en eso, pero no hay pruebas con usuarios.

## 2. Rasgos históricos y evolución

**Histórico, conservar:** logotipo FIA'O, rojo, amarillo, crema, carbón, Poppins, página roja, píldoras, tarjetas, puntada, resaltador y modo oscuro cálido (pedido por el usuario para no cansar la vista).

| Momento | Qué pasó |
|---|---|
| Octubre 2026 | Entran los logos FIA'O y las variables de tema en el repositorio original |
| `d292514` → revertido en `444193d` | Rediseño que quitó el campo rojo, las píldoras y las tarjetas. **Rechazado** |
| `b527f6a` | Segundo intento («la libreta»): quedó apagado. **Rechazado** |
| Diciembre 2026 | Evolución sobre la identidad previa: `docs/design/EVOLUCION-VISUAL.md`. **Sin aprobación** |

**No repetir:** quitar el rojo, las píldoras o las tarjetas.

## 3. Logotipo y activos

Palabra «FIA'O»: letras blancas y **O amarilla** sobre rojo. No redibujar.

| Archivo | Qué es | Uso |
|---|---|---|
| `public/fiao-logo.svg` | Logo sin fondo (`viewBox 11.61 20.37 25.91 7.51`) | Componente `Logo.jsx` y barra superior Android |
| `public/Logo-fiao-1024x1024.png` | Logo en placa roja redondeada | Favicon, icono web, `manifest.json` |
| `public/Logo-fiao-64x64.svg` | Versión en placa | Favicon y `manifest.json` |
| `public/Logo-fiao-{120x40,200x67,300x100}.svg` | Versiones en placa | No se encontró uso en el código |
| `android/.../res/drawable/logo_fiao.xml` | Letras `fiao_logo` (rojas en claro, blancas en oscuro) y O amarilla | Widget y pantalla de actualización |
| `android/.../res/drawable/arranque.xml`, `arranque_animado.xml` | Logo blanco con O amarilla | Splash |
| `android/.../res/mipmap-*/ic_launcher*` | Icono de la app, fondo `#B91C1C` | Lanzador |
| `drawable*/ic_stat_fiao.png` | Icono de avisos | Recordatorio |

Archivo maestro editable (AI, Figma u otro): **pendiente**; no está en el repositorio. Autor y titularidad del logo: **pendiente** (usuario).

**Tamaños observados en el código** (no son mínimos aprobados):

| Lugar | Alto |
|---|---|
| Barra web | 20 px (`h-5`), 24 px desde `sm` |
| Barra superior Android, pie web | 20 px |
| Panel lateral de acceso web | 32 px |
| Acceso Android | 34 px; 24 px con teclado |
| Pantalla de actualización | 24 dp |
| Widget | 66 × 19 dp |

- Tamaño mínimo: **pendiente**. Decide el usuario o el especialista de marca.
- Área de respeto: **pendiente**. La decide la misma persona.

**Fondos usados hoy:** rojo, píldora `#A01717`, barra oscura `#7A1818`. Sobre fondo claro la web lo mete en una placa roja. Android usa letras rojas sobre crema (variante implementada, **pendiente de aprobación**; la O amarilla sobre crema contrasta 1.43:1).

**Usos a evitar (propuesta):** deformar, recolorear fuera de las variantes de la tabla, poner el logo blanco sobre crema o blanco, cambiar el apóstrofo o la O, añadir sombras o degradados.

**La O como recurso** (`BrandRing.jsx`, `.fiao-ring`): aro grande recortado por el borde de una sección con `overflow-hidden`. Grosor = 19 % del tamaño. Amarillo `#F9D103` o `--page-ring` (casi invisible, de fondo). Usos: portada (600 px y 460 px) y panel (620 px). Es un motivo decorativo, no sustituye el logotipo completo ni autoriza una O aislada como icono de app.

## 4. Color

### Marca

| Color | HEX | RGB | Papel |
|---|---|---|---|
| Rojo FIA'O | `#B91C1C` | 185, 28, 28 | Fondo de página claro, acento, botón de guardar |
| Amarillo | `#F9D103` | 249, 209, 3 | Actuar, pestaña activa, resaltador, la O |
| Crema | `#FFFBEB` | 255, 251, 235 | Hoja |
| Carbón | `#2D2926` | 45, 41, 38 | Texto, barra inferior, pie |
| Blanco | `#FFFFFF` | 255, 255, 255 | Tarjetas y texto sobre rojo |

Amarillo para actuar, rojo para la página y la marca. El estado nunca depende solo del color (`StatusBadge.jsx`).

### Tokens por tema (`src/index.css`, `:root` y `.dark`)

| Token | Claro | Oscuro |
|---|---|---|
| `--page-bg` | `#B91C1C` | `#1B1614` |
| `--navbar-bg` | `#B91C1C` | `#7A1818` |
| `--navbar-pill` | `#A01717` | `#7A1818` |
| `--surface` | `#FFFBEB` | `#27201C` |
| `--surface-alt` | `#FFFDF0` | `#221B18` |
| `--white` (tarjeta) | `#FFFFFF` | `#352C27` |
| `--text` | `#2D2926` | `#F2E9DA` |
| `--text-muted` | `#6B6357` | `#CBBDA6` |
| `--text-faint` | `#766C58` | `#A89B86` |
| `--accent-text` | `#B91C1C` | `#F0897F` |
| `--on-yellow` | `#2D2926` | `#2D2926` |
| `--btn-solid` | `#2D2926` | `#B91C1C` |
| `--border-cream` | `#F0E6C5` | `#403631` |
| `--field-border` | `#9C8F70` | `#8A7B6E` |
| `--ok-bg` / `--ok-text` | `#D1FAE5` / `#065F46` | `#143D2E` / `#86E0B7` |
| `--warn-bg` / `--warn-text` | `#FEF3C7` / `#92400E` | `#4A3512` / `#F2C766` |
| `--bad-bg` / `--bad-text` | `#FEE2E2` / `#991B1B` | `#4D2020` / `#F4A6A6` |
| `--switch-off` | `#8A7F6C` | `#8A7B6E` |
| `--focus` / `--focus-halo` | `#2D2926` / `#F9D103` | `#F9D103` / `#1B1614` |
| `--page-ring` | `#A81818` | `#231C19` |

Otros valores fijos: barra inferior `#2D2926` / `#3A302B` (`--dock-bg`), texto de barra `#F4EAD5`, aviso `#B45309` y actualización `#166534` (`.fiao-pill-*`), barra de venta `#453A34` en oscuro. Gráficos (`Reports.jsx`): `#B91C1C`, `#F9D103`, `#FCA5A5`, `#059669`.

Hay además tokens HSL de shadcn (`--primary`, `--muted-foreground`, `--card`…) usados en las pantallas de acceso. Los `--chart-*` y `--sidebar-*` son valores genéricos, no de marca.

El tema se guarda en `fiao-theme`; sin elección, sigue al sistema (`src/lib/theme.js`).

### Contraste WCAG (calculado con script sobre los valores del código)

Mínimos AA: 4.5 texto normal, 3 texto grande y elementos gráficos necesarios.

| Par | Claro | Oscuro |
|---|---|---|
| Texto sobre hoja / tarjeta | 13.90 / 14.42 | 13.32 / 11.32 |
| Texto suave sobre hoja / tarjeta | 5.71 / 5.92 | 8.68 / 7.38 |
| Texto tenue sobre hoja / tarjeta | 4.99 / 5.18 | 5.88 / 5.00 |
| Acento sobre hoja / tarjeta | 6.24 / 6.47 | 6.56 / 5.57 |
| Blanco sobre página | 6.47 | 17.93 |
| Blanco sobre barra en píldora | 7.99 | 10.65 |
| Carbón sobre amarillo | 9.71 | 9.71 |
| Blanco sobre botón rojo | 6.47 | 6.47 |
| Estado correcto / aviso / malo | 6.78 / 6.37 / 6.80 | 7.69 / 7.26 / 7.03 |
| Borde de campo sobre tarjeta | 3.19 | 3.33 |

**No llegan al mínimo:**

| Par | Valor | Dónde | Comentario |
|---|---|---|---|
| Amarillo sobre rojo | 4.36 | Palabras amarillas del título de portada | Pasa por ser texto grande. No usar en texto pequeño |
| Amarillo sobre hoja | 1.43 | Tramo «A tiempo» de `DebtBar`, barra del widget, botón amarillo y O del logo sobre crema | Las cifras y textos van escritos; el borde no se distingue bien |
| Acento sobre amarillo | 1.65 (oscuro) | Tramos de `DebtBar` | Hay separador y cifras |
| `#FCA5A5` sobre hoja | 1.83 (claro) | Barra «Vencido» de Informes | Lleva contorno `--bad-text` |
| Rojo sobre hoja / tarjeta | 2.48 / 2.11 (oscuro) | Fondo de botón rojo e interruptor encendido | El texto y la bolita blancos sí pasan (6.47); el contorno no |
| Blanco sobre `--destructive` | 3.61 (claro) | Token shadcn | No se vio uso fuera de `components/ui` |
| `--border-cream` sobre hoja | 1.20 / 1.37 | Bordes de tarjeta | Solo separan; no informan |
| Puntada web sobre hoja | 1.63 / 1.78 | `.fiao-stitch` | Decorativa |

El foco oscuro sobre rojo mide 2.23, pero se ve por el halo amarillo (4.36).

## 5. Tipografía

**Poppins** en todo (`--font-heading`, `--font-body`, `--font-display`). Web: `@fontsource/poppins` 5.3.1, **licencia SIL OFL 1.1** (`node_modules/@fontsource/poppins/LICENSE`), subconjunto latino, pesos 400, 500, 600, 700 y 800 (`src/main.jsx`). Android: `res/font/poppins_{media,negrita,gruesa}.ttf` (500, 700, 800). Copia de la licencia: `docs/licencias/Poppins-OFL.txt`.

| Nivel | Tamaño / peso | Archivo |
|---|---|---|
| Título de portada | 2.6rem → `text-6xl` → 4.1rem, 800, interlineado 1.05 | `Home.jsx` |
| Título de sección pública | `text-3xl` → `text-5xl`, 700 | `Home.jsx` |
| Título de pantalla | `text-3xl` → `text-4xl`, 700 | `PageHeading.jsx` |
| Título de pantalla Android | 1.6rem, interlineado 1.12, −0.02em | `index.css` |
| Cifra principal | 2.6rem → `text-6xl`, 800, con `.fiao-marker` | `Dashboard.jsx` |
| Cifra principal Android | `clamp(1.7rem, 8.6vw, 2.4rem)`, 800 | `MobileDashboard.jsx` |
| Título de panel | `text-lg`, 700 | `Dashboard.jsx` |
| Cuerpo | 14–18 px; en portada 0.9375rem | varios |
| Etiqueta de campo | `text-xs`, 600 | `styles.js` |
| Meta | 11–12 px | `MobileDashboard.jsx` |
| Pantallas Compose | 14, 15, 16 y 30 sp; interlineado 1.4 | `Tema.kt`, `ActualizarActivity.kt` |

Reglas implementadas: cifras con `.fiao-num` (en columna, con «FIAO Cifras»), `text-wrap: balance` en títulos, raíz Android a 14.5 px y campos a 16 px.

No hay una escala tipográfica formal (tokens): **pendiente**.

## 6. Geometría

| Elemento | Valor | Archivo |
|---|---|---|
| Espaciado | Escala de Tailwind (base 4 px). Sin tokens propios | `tailwind.config.js` |
| Contenedor | `max-w-6xl`; acceso `max-w-5xl`; ventanas `max-w-md` | páginas |
| Radio de panel grande | 28 px (`rounded-[28px]`, `.fiao-hero`) | varios |
| Radio de tarjeta / fila | 16 px (`rounded-2xl`), 18 px (`.fiao-client`, `.fiao-row`), 24 px (`rounded-3xl`) | varios |
| Radio de campo | 12 px (`rounded-xl`) | `styles.js` |
| Botones y chips | Píldora (`rounded-full`) | varios |
| Hoja inferior | 30 px arriba | `.fiao-sheet` |
| `--radius` shadcn | 0.5rem | `index.css` |
| Puntada | 1.5 px discontinua, a 8 px del borde, radio 23 px | `.fiao-stitch` |
| Renglones | Separador 1.5 px discontinuo | `.fiao-ruled` |
| Sombra de tarjeta | `0 1px 2px rgba(70,8,8,.22), 0 8px 20px rgba(70,8,8,.14)`; oscuro `0 1px 2px rgba(0,0,0,.35)` | `--shadow-card` |
| Sombra de ventana | `0 20px 50px rgba(0,0,0,.35)` | `Modal.jsx` |
| Sombra de barra inferior | `0 16px 36px rgba(0,0,0,.38)` + borde interior blanco 7 % | `.fiao-dock` |
| Zona de toque | 44 px habitual; botón principal 48–54 px; pestaña 48 px | varios |

Densidad: amplia en portada y cifra principal; compacta en listas (renglones).

## 7. Iconos, imágenes y texturas

| Recurso | Uso | Licencia |
|---|---|---|
| `lucide-react` 0.475.0 | Iconos web, línea, trazo 2–2.5 (3 en el «+») | ISC; partes de Feather bajo MIT (`node_modules/lucide-react/LICENSE`) |
| Iconos vectoriales Android (`ic_atajo_*`, `ic_ojo*`) | Atajos y widget | Origen **sin comprobar** |
| Logos de Google, Microsoft y otros | Botones de acceso | Marcas de terceros; seguir sus normas |
| Recharts 2.15.4 | Gráfico de Informes | MIT |
| Teselas OpenFreeMap (`positron`, `dark`) | Mapa | Servicio externo; atribución activa en el mapa. Condiciones **sin comprobar** |
| Fotos de producto | Las pone cada comercio por URL | No son activos de FIA'O |

- Recursos gráficos propios: aro «O», puntada, resaltador, renglones, píldoras, iniciales en círculo arena (`Avatar.jsx`; el rojo queda para lo vencido).
- Fotografía: se aprueba como requisito buscar imágenes HD auténticas de comercios panameños y personas chino-panameñas en contextos comerciales locales, con representación respetuosa y sin estereotipos. Priorizar fotografía original con autorización; admitir recursos con licencia explícita que permita el uso previsto. No inventar clientes, testimonios, avales ni escenas presentadas como reales. La colección visual disponible todavía debe investigarse y verificarse: esta aprobación no significa que ya existan fotos autorizadas en el repo.
- Demostraciones: se usa el producto real con datos de ejemplo (`AppPhone.jsx`, `DemoPage.jsx`).
- Sin emoji en estados vacíos ni en el tutorial: cada teléfono los dibuja a su manera. Cuando nadie debe se dice en grande (`AllSettled.jsx`), y una cuenta saldada lleva el sello «Al día» (`.fiao-stamp`), que se estampa una sola vez.
- Los importes en columna usan «FIAO Cifras», las diez cifras de Poppins con el mismo ancho (`scripts/cifras-poppins.py`, SIL OFL). La cifra principal sigue en Poppins.
- El historial de un cliente lleva la fecha al margen, tras una línea roja. Lo pagado baja el tono y dice «Pagado»; tachar queda reservado para lo anulado.
- La cabecera de acceso Android tiene dos brillos radiales (`.fiao-auth-hero`). No extenderlos (propuesta).

## 8. Composición

Principio acordado: **«lo que se toca es tarjeta; lo que se lee es renglón».**

- Una cifra manda por pantalla y lleva el resaltador.
- Página roja, hoja crema con puntada, amarillo para actuar.
- Textos cortos. Enseñar antes que explicar.
- Cada pantalla tiene su jerarquía; no hay plantilla única.

| Pantalla | Qué manda | Estado |
|---|---|---|
| Portada | Título y producto real; superficies rojo → blanco → crema → carbón → rojo → crema → rojo | Implementado; la dirección visual A está aprobada, la ejecución concreta se sigue puliendo |
| Panel | Deuda pendiente, barra vencido / a tiempo, «Anotar fiado» y «Registrar pago», a quién cobrar | Implementado |
| Fiados | Una cuenta por cliente: saldo, formulario e historial (`.fiao-account`) | Implementado |
| Clientes | Lista de tarjetas y cobros | Implementado |
| Productos y venta | A quién, qué se lleva, total; barra fija del total (`.fiao-sale`) | Implementado |
| Informes | «Te deben hoy» con resaltador, cifras del periodo en renglones, gráfico | Implementado |
| Perfil / configuración | Secciones de formulario y cuenta en renglones | Implementado |

## 9. Componentes y patrones

| Patrón | Dónde | Regla |
|---|---|---|
| Botón principal | `yellowButton` | Píldora amarilla |
| Guardar movimiento | `redButton` | Píldora roja |
| Filtro / pestaña | `Chip.jsx` | Marcado amarillo sobre rojo, rojo sobre hoja |
| Estado | `StatusBadge.jsx`, `Note.jsx` | Color + texto |
| Deuda | `DebtBar.jsx` | Barra + cifras escritas |
| Fila que abre algo | `.fiao-link` | Borde amarillo al pasar el cursor |
| Ventana | `Modal.jsx` | En Android es hoja inferior |
| Navegación | `Navbar.jsx` / `BottomDock.jsx` | Píldora; activa en amarillo |
| Datos no leídos | `QueryState`, `QueryNotice` | Nunca mostrar un cero falso |

Bibliotecas externas: adaptar color, Poppins, radios y movimiento antes de usar. Comprobar licencia. No añadir Material al diseño Compose (`Tema.kt`). No presentar el kit `ui/` sin adaptar.

## 10. Movimiento e interacción

Solo CSS en la web, corto, con significado.

| Movimiento | Duración | Curva |
|---|---|---|
| Pulsar píldora | 120 ms, escala 0.98 (Android 0.97) | — |
| Color y filtro | 150 ms | — |
| Hover de fila | 150 ms | — |
| Despliegue (flecha) | 200 ms | `ease-out` |
| Barra de deuda | 300 ms | `ease-out` |
| Entrada de pantalla Android | 260 ms | `--ease-out` = `cubic-bezier(0.2, 0.9, 0.25, 1)` |
| Pestaña inferior | 280 ms | `--ease-out` |
| Hoja inferior | 340 ms | `--ease-out` |
| Barra inferior al entrar, portada | 500 ms | `--ease-out` / `cubic-bezier(0.23, 1, 0.32, 1)` |
| Logo de acceso (`fiao-pop`) | 600 ms | `--ease-out` |
| Renglón nuevo de la demo | 700 ms, marcado amarillo | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Splash Android 12+ | 520 ms (`values-v31/styles.xml`) | en `arranque_animado.xml` |

- Guía de la etapa de diseño: interfaz por debajo de 300 ms. Las excepciones de la tabla (340–700 ms) están implementadas; revisarlas es **pendiente**.
- La barra web no se anima al navegar.
- Movimiento reducido: respetado en CSS (`prefers-reduced-motion`). Compose sigue el ajuste del sistema (revisado en su código, no probado).
- Vibración al guardar (Android): `confirmHaptic`.
- Animar `transform` y `opacity`. La pestaña inferior anima `flex-grow` y `max-width`: vigilar rendimiento en teléfonos modestos.

## 11. Voz y microcopy

Observado en el producto (la voz formal está **pendiente**, decide el usuario):

- Tuteo, frases cortas y palabras de tienda: fiado, abono, vencido, a quién cobrar.
- Botón = verbo + cosa: «Anotar fiado», «Registrar pago».
- Errores: qué pasó y qué hacer. «No se pudo descargar. Revisa la conexión: lo que ya bajó se conserva.»
- Confirmaciones: decir si quedó guardado en el teléfono o confirmado.
- WhatsApp: FIA'O escribe; la persona revisa y envía.
- Cada texto en español e inglés.
- No inventar testimonios, cifras, premios ni promesas.

## 12. Responsive y accesibilidad

- Móvil primero; cortes de Tailwind (`sm`, `lg`) y ajustes a 380 px en Android.
- Foco visible de 2 px con halo; enlace «Saltar al contenido».
- Zonas de toque de 44 px o más (algunos enlaces de Android miden menos: **sin auditar**).
- `aria-current`, `aria-pressed`, `role="switch"`, ventanas con foco y Esc (`useDialog`).
- Márgenes seguros y teclado en Android (`--sat`, `--sab`, `data-kb`).
- Letra grande del sistema, lector de pantalla y teléfono real: **sin comprobar** en este manual.

## 13. Android, Compose y widget

**Se conserva:** paleta, Poppins, hoja con puntada, resaltador, píldora amarilla, barra vencido / a tiempo.

**Se respeta de Android:** Atrás del sistema, márgenes seguros, hojas inferiores, splash del sistema, permisos, confirmación de instalación, accesos del icono.

| Pieza | Valores | Archivo |
|---|---|---|
| Colores | Repiten los web; `fiao_puntada` `#E3D5A6` / `#54473F` es propio | `values*/fiao_colors.xml` |
| Hoja Compose | Radio 28 dp, puntada a 8 dp, radio 20 dp, trazo 1.5 dp (7/6) | `marca/Tema.kt` |
| Resaltador Compose | Claro: amarillo al 75 %, desde el 56 % del alto. Oscuro: línea fina al 82 % | `marca/Tema.kt` |
| Botón Compose | Píldora, alto 54 dp, borde 1.5 dp en el secundario | `marca/Tema.kt` |
| Widget | Hoja 24 dp, puntada a 6 dp (6/5), botones 24 dp de radio y 48 dp de alto | `drawable/widget_*.xml`, `ResumenWidget.kt` |

Los widgets muestran totales y recuentos, nunca nombres; las cifras se pueden ocultar en todos a la vez. Con un solo cliente atrasado, el total vencido es lo que debe esa persona. La letra de los widgets con cifras crece hasta un 15 % con la del teléfono: con más se pisarían los renglones. «Anotar rápido» no lleva hoja en los tamaños pequeños, para que los botones no bajen de 48 dp.

## 14. Correspondencia con el código

| Qué | Fuente |
|---|---|
| Colores y sombra | `src/index.css` (`:root`, `.dark`) |
| Puente Tailwind (tokens shadcn, fuentes, radios) | `tailwind.config.js` |
| Estilos repetidos | `src/components/shared/styles.js` |
| Logo y aro | `shared/Logo.jsx`, `shared/BrandRing.jsx` |
| Android web | bloque `html.is-native` de `index.css`, `src/native/` |
| Android nativo | `values*/fiao_colors.xml`, `marca/*.kt`, `widget/` |

Los tokens `--*` de marca no están en Tailwind: se usan con `style` o hay HEX escritos a mano en los componentes. Un cambio de color exige buscar el HEX en `src/` y en `android/`.

## 15. Capturas y referencias

No hay capturas en `docs/`. Se **regeneran** abriendo la app (`npm run dev`, o el emulador Android) sobre el commit de referencia. Faltan: portada, panel, fiados, informes, acceso, widget y actualización, en claro y oscuro.

## 16. Incoherencias conocidas

| Tema | Web | Android u otro sitio |
|---|---|---|
| Nombre | `FIA'O` (`manifest.json`) | `Fiao` (`strings.xml`, `capacitor.config.ts`) |
| Puntada | Roja translúcida | Beige / marrón (`fiao_puntada`) |
| Resaltador | Claro: 54–80 %, 90 %; oscuro: línea fina 80–87 % | Compose: 56–90 %, 75 %; oscuro: línea fina 82–89 % |
| Sección de fiados | Pestaña «Fiados»; título «Fiados y pagos» | El antiguo «Créditos» ya no está |
| Acción de fiado | «Anotar fiado» en panel; «Registrar fiado» en formulario | Atajo «Anotar fiado» |
| Total | «Deuda pendiente» (panel); «Te deben hoy» (Informes) | Widget «Te deben» |

## 17. Hacer y evitar

| Hacer | Evitar |
|---|---|
| Conservar rojo, amarillo, crema, píldoras y tarjetas | Página blanca, botones cuadrados, barra lateral |
| Tarjeta solo si se toca | Tarjetas dentro de tarjetas |
| Una cifra principal con resaltador | Cuatro estadísticas iguales |
| Producto real con datos de ejemplo | Teléfonos dibujados o funciones falsas |
| Escribir las cifras junto a la barra | Comunicar solo con color |
| Movimiento corto y con motivo | Animar todo, blobs, brillos, 3D |
| Logotipo FIA'O completo y O integrada en el wordmark | O amarilla aislada como icono o toldo de tienda como motivo |
| Usar los tokens | Colores nuevos sin aprobación |

## 18. Pendiente de aprobación o definición

| Decisión | Quién |
|---|---|
| Dirección visual A — «Libreta viva» | Aprobada por el usuario el 25-12-2026; la ejecución se evoluciona sin rebranding |
| Nombre en Android: «Fiao» o «FIA'O» | Usuario |
| Unificar «Fiados» / «Fiados y pagos» y los verbos anotar / registrar | Usuario |
| Tamaño mínimo, área de respeto y fondos del logo | Usuario o especialista |
| Variante de logo rojo sobre crema | Usuario |
| Misión, valores, personalidad, posicionamiento y voz | Usuario |
| Amarillo sobre crema en la O del logo y contorno del botón rojo en oscuro (sección 4) | Usuario |
| Fotografía HD auténtica de comercios panameños y personas chino-panameñas, con autorización/licencia | Requisito aprobado; fuentes concretas aún por verificar |
| Estilo de ilustración y uso de emoji | Usuario |
| Escala tipográfica y de espaciado como tokens | Desarrollo, con visto bueno |
| Contratar branding externo | Usuario (ver `BRANDING-HANDOFF.md`) |
