# FIA'O · Hoja de marca (PREVIEW)

Borrador para aprobación del propietario. No inventa una identidad: documenta y ordena la que FIA'O ya tiene (logotipo, rojo, amarillo, crema, Poppins)
y la aplica con reglas. Referencias: ver `docs/reference-map.md`.

## 1. Logotipo

Los archivos originales siguen intactos en `/public`. Nada se redibujó, no se tocó la O amarilla y no se creó ninguna variante.

| Archivo | Lienzo | Uso recomendado |
|---|---|---|
| `Logo-fiao-120x40.svg` | 3:1 | Encabezado público, barra lateral, tamaños pequeños |
| `Logo-fiao-200x67.svg` | ~3:1 | Panel lateral de acceso, piezas medianas |
| `Logo-fiao-300x100.svg` | 3:1 | Pie de página, piezas grandes |
| `Logo-fiao-64x64.svg` | cuadrado | Solo el rail de iconos; ver hallazgo |
| `Logo-fiao-1024x1024.png` | cuadrado | Icono de aplicación existente (no se modifica) |

**Hallazgos de la auditoría** (renderizados sobre blanco, crema, oscuro y rojo):

- Las cuatro SVG son el **mismo distintivo** (rojo, "FIA'" blanco, O amarilla) en lienzos distintos.
- La de 64×64 **no es un icono cuadrado**: el distintivo ocupa cerca del 40 % de la altura del lienzo. Para favicon o icono de app hace falta una evolución del logotipo, que requiere aprobación explícita.
- Sobre el rojo de marca el distintivo se funde con el fondo y quedan el texto blanco y la O amarilla. Es legible, pero no es la forma completa del logotipo.
- Sobre blanco, crema y oscuro se ve completo y legible. A 24 px de altura (72 px de ancho) sigue siendo legible a simple vista.

**Reglas de uso**

- Altura mínima: 24 px (variantes horizontales) y 48 px (variante 64×64). `BrandLogo` solo fija la altura, así que nunca deforma, y aplica el mínimo.
- Área de protección (propuesta, pendiente de aprobación): un cuarto de la altura del logotipo en todos los lados, libre de texto y bordes.
- Fondos permitidos: blanco, crema (#FFFDF0), oscuro (#1B1614 y #2D2926). Rojo de marca solo en el panel lateral de acceso, que ya lo usaba.
- Prohibido: deformar, recolorear, cambiar la O, añadir sombras o brillos, girar, ponerlo sobre una foto sin contraste, redibujarlo.

## 2. Color

El rojo es la **firma** (botón primario, enlaces, foco), no el relleno de la página. La base es crema y blanco; el amarillo lleva siempre texto oscuro.

| Token | Variable CSS | Claro HEX | Claro HSL | Oscuro HEX | Oscuro HSL | Uso |
|---|---|---|---|---|---|---|
| brand-primary | `--fiao-brand-primary` | #B91C1C | 0 74% 42% | #B91C1C | 0 74% 42% | Rojo FIA'O: relleno de botón primario y foco de marca (texto blanco encima) |
| brand-primary-hover | `--fiao-brand-primary-hover` | #991B1B | 0 70% 35% | #DC2626 | 0 72% 51% | Estado hover del botón primario |
| brand-accent | `--fiao-brand-accent` | #F9D103 | 50 98% 49% | #F9D103 | 50 98% 49% | Amarillo FIA'O: pestaña activa, numeración, resaltador (siempre con texto oscuro) |
| brand-text | `--fiao-brand-text` | #B91C1C | 0 74% 42% | #F0897F | 5 79% 72% | Rojo como texto o enlace (en oscuro se aclara para mantener contraste) |
| on-brand | `--fiao-on-brand` | #FFFFFF | 0 0% 100% | #FFFFFF | 0 0% 100% | Texto sobre el relleno rojo |
| on-accent | `--fiao-on-accent` | #2D2926 | 26 8% 16% | #2D2926 | 26 8% 16% | Texto sobre amarillo |
| page-bg | `--fiao-page-bg` | #FFFDF0 | 52 100% 97% | #1B1614 | 17 15% 9% | Fondo de página |
| surface | `--fiao-surface` | #FFFFFF | 0 0% 100% | #27201C | 22 16% 13% | Paneles y barras |
| surface-raised | `--fiao-surface-raised` | #FFFFFF | 0 0% 100% | #352C27 | 21 15% 18% | Campos y filas dentro de un panel |
| surface-tint | `--fiao-surface-tint` | #FFFBEB | 48 100% 96% | #221B18 | 18 17% 11% | Superficie crema para secciones y zonas destacadas |
| surface-hover | `--fiao-surface-hover` | #FBF3D6 | 47 82% 91% | #352C27 | 21 15% 18% | Hover de elementos neutros |
| text-primary | `--fiao-text-primary` | #2D2926 | 26 8% 16% | #F2E9DA | 38 48% 90% | Texto principal |
| text-secondary | `--fiao-text-secondary` | #5F574C | 35 11% 34% | #CBBDA6 | 37 26% 72% | Descripciones y metadatos |
| text-faint | `--fiao-text-faint` | #6F6659 | 35 11% 39% | #B3A68F | 38 19% 63% | Texto tenue (cumple 4.5:1; sustituye al heredado en la web) |
| border-subtle | `--fiao-border-subtle` | #F0E6C5 | 46 59% 86% | #403631 | 20 13% 22% | Separadores internos (borde crema) |
| border-panel | `--fiao-border-panel` | #E3D7AE | 46 49% 79% | #4A3F39 | 21 13% 26% | Contorno de paneles |
| border-strong | `--fiao-border-strong` | #8A8068 | 42 14% 47% | #8C7F6C | 36 13% 49% | Contorno de controles (3:1) |
| focus-ring | `--fiao-focus-ring` | #B91C1C | 0 74% 42% | #F9D103 | 50 98% 49% | Anillo de foco visible (rojo en claro, amarillo en oscuro) |
| success / success-bg | `--fiao-success` | #065F46 | 163 88% 20% | #86E0B7 | 153 59% 70% | Éxito: texto |
|  | `--fiao-success-bg` | #D1FAE5 | 149 80% 90% | #143D2E | 158 51% 16% | Éxito: fondo |
| warning / warning-bg | `--fiao-warning` | #7A3510 | 21 77% 27% | #F2C766 | 42 84% 67% | Advertencia: texto |
|  | `--fiao-warning-bg` | #FEF3C7 | 48 96% 89% | #4A3512 | 38 61% 18% | Advertencia: fondo |
| danger / danger-bg | `--fiao-danger` | #991B1B | 0 70% 35% | #F4A6A6 | 0 78% 80% | Error o vencido: texto |
|  | `--fiao-danger-bg` | #FEE2E2 | 0 93% 94% | #4D2020 | 0 41% 21% | Error o vencido: fondo |
| info / info-bg | `--fiao-info` | #1E3A8A | 224 64% 33% | #BFDBFE | 213 97% 87% | Información: texto |
|  | `--fiao-info-bg` | #DBEAFE | 214 95% 93% | #1E3A5F | 214 52% 25% | Información: fondo |

**Puente con los tokens heredados (solo web).** En `html:not(.is-native)`, `--page-bg`, `--surface`, `--white`, `--text`, `--text-muted`, `--text-faint`, `--accent-text`, `--border-cream` y los de estado apuntan a estos
tokens, y los tokens de shadcn (`--primary`, `--ring`, `--border`...) se alinean con la marca. Android conserva los valores originales. `--on-page` es blanco en Android y texto oscuro en la web.

**Hallazgo:** el `--text-faint` heredado (#9A8F7A sobre blanco = 3.19:1) no llega a AA para texto normal. En la web se sustituye por #6F6659 (5.64:1). En Android no se tocó y sigue por debajo de AA.

**Contraste (WCAG 2.2 AA).** Calculado con `scripts/contrast-check.mjs`; la prueba `tests/preview-contracts.test.mjs` comprueba además que el CSS y esta tabla no se desvían.

| Modo | Par | Relación | Mínimo | Resultado |
|---|---|---|---|---|
| claro | texto principal / página (#2D2926 sobre #FFFDF0) | 14.11:1 | 4.5:1 | PASS |
| claro | texto principal / superficie (#2D2926 sobre #FFFFFF) | 14.42:1 | 4.5:1 | PASS |
| claro | texto secundario / página (#5F574C sobre #FFFDF0) | 6.96:1 | 4.5:1 | PASS |
| claro | texto secundario / superficie (#5F574C sobre #FFFFFF) | 7.11:1 | 4.5:1 | PASS |
| claro | texto tenue (metadatos) / superficie (#6F6659 sobre #FFFFFF) | 5.64:1 | 4.5:1 | PASS |
| claro | rojo de marca (texto, enlaces) / superficie (#B91C1C sobre #FFFFFF) | 6.47:1 | 4.5:1 | PASS |
| claro | rojo de marca (texto, enlaces) / página (#B91C1C sobre #FFFDF0) | 6.33:1 | 4.5:1 | PASS |
| claro | texto sobre botón primario (#FFFFFF sobre #B91C1C) | 6.47:1 | 4.5:1 | PASS |
| claro | texto sobre botón primario (hover) (#FFFFFF sobre #991B1B) | 8.31:1 | 4.5:1 | PASS |
| claro | texto oscuro sobre amarillo (#2D2926 sobre #F9D103) | 9.71:1 | 4.5:1 | PASS |
| claro | borde de control / superficie (componente) (#8A8068 sobre #FFFFFF) | 3.91:1 | 3:1 | PASS |
| claro | anillo de foco / superficie (componente) (#B91C1C sobre #FFFFFF) | 6.47:1 | 3:1 | PASS |
| claro | anillo de foco / página (componente) (#B91C1C sobre #FFFDF0) | 6.33:1 | 3:1 | PASS |
| claro | éxito texto / fondo (#065F46 sobre #D1FAE5) | 6.78:1 | 4.5:1 | PASS |
| claro | advertencia texto / fondo (#7A3510 sobre #FEF3C7) | 8.04:1 | 4.5:1 | PASS |
| claro | error texto / fondo (#991B1B sobre #FEE2E2) | 6.80:1 | 4.5:1 | PASS |
| claro | información texto / fondo (#1E3A8A sobre #DBEAFE) | 8.49:1 | 4.5:1 | PASS |
| oscuro | texto principal / página (#F2E9DA sobre #1B1614) | 14.89:1 | 4.5:1 | PASS |
| oscuro | texto principal / superficie (#F2E9DA sobre #27201C) | 13.32:1 | 4.5:1 | PASS |
| oscuro | texto secundario / página (#CBBDA6 sobre #1B1614) | 9.70:1 | 4.5:1 | PASS |
| oscuro | texto secundario / superficie (#CBBDA6 sobre #27201C) | 8.68:1 | 4.5:1 | PASS |
| oscuro | texto tenue (metadatos) / superficie (#B3A68F sobre #27201C) | 6.69:1 | 4.5:1 | PASS |
| oscuro | rojo de marca (texto, enlaces) / superficie (#F0897F sobre #27201C) | 6.56:1 | 4.5:1 | PASS |
| oscuro | rojo de marca (texto, enlaces) / página (#F0897F sobre #1B1614) | 7.33:1 | 4.5:1 | PASS |
| oscuro | texto sobre botón primario (#FFFFFF sobre #B91C1C) | 6.47:1 | 4.5:1 | PASS |
| oscuro | texto sobre botón primario (hover) (#FFFFFF sobre #DC2626) | 4.83:1 | 4.5:1 | PASS |
| oscuro | texto oscuro sobre amarillo (#2D2926 sobre #F9D103) | 9.71:1 | 4.5:1 | PASS |
| oscuro | borde de control / superficie (componente) (#8C7F6C sobre #27201C) | 4.10:1 | 3:1 | PASS |
| oscuro | anillo de foco / superficie (componente) (#F9D103 sobre #27201C) | 10.80:1 | 3:1 | PASS |
| oscuro | anillo de foco / página (componente) (#F9D103 sobre #1B1614) | 12.08:1 | 3:1 | PASS |
| oscuro | éxito texto / fondo (#86E0B7 sobre #143D2E) | 7.69:1 | 4.5:1 | PASS |
| oscuro | advertencia texto / fondo (#F2C766 sobre #4A3512) | 7.26:1 | 4.5:1 | PASS |
| oscuro | error texto / fondo (#F4A6A6 sobre #4D2020) | 7.03:1 | 4.5:1 | PASS |
| oscuro | información texto / fondo (#BFDBFE sobre #1E3A5F) | 8.10:1 | 4.5:1 | PASS |

Ningún estado se comunica solo con color: las insignias llevan texto y una marca (círculo, o rombo en errores).

## 3. Tipografía

Familia única: **Poppins**, la que ya se cargaba. No se añadió ninguna segunda familia.

| Rol | Clase | Tamaño | Notas |
|---|---|---|---|
| Display | `fx-display` | 36 a 56 px fluido | Solo el titular del hero |
| H1 | `fx-h1` | 26 a 34 px fluido | Título de página |
| H2 | `fx-h2` | 22 a 28 px fluido | Título de sección |
| H3 | `fx-h3` | 18 px | Título de bloque |
| Cuerpo | `fx-body` | 16 px, interlineado 1.6 | Largo de línea máximo `fx-measure` (62ch) |
| Pequeño | `fx-small` | 14 px | Metadatos |
| Leyenda | `fx-caption` | 12 px | Pies de figura, ayudas |
| Etiqueta | `fx-label` | 14 px, 600 | Etiquetas de campo y de bloque |
| Importes | `fx-num` | — | `font-variant-numeric: tabular-nums`; importes alineados a la derecha en tablas |

Pendiente de verificar en un navegador real: que Poppins exponga cifras tabulares. Si no las expone, la alineación a la derecha sigue ordenando los importes.

## 4. Fotografía

Dirección aprobada: fotografía editorial y documental, nítida, luz natural o comercial realista; comerciantes y tiendas de pequeño comercio como protagonistas,
con diversidad de edades, géneros y contextos, sin estereotipos. Se usa en el hero, para explicar una tarea o en una sección humana; nunca como fondo de texto largo
ni tapando caras o manos. Una foto de stock ambienta, no prueba una historia. **Aún no hay ninguna**: ver `docs/brand-assets.md`.

## 5. Recursos gráficos propios (libreta de fiados)

- **Resaltador** (`fx-marker`): una marca amarilla bajo la frase clave del hero. Se usa una vez en la página pública.
- **Regla**: las funciones llevan un filete superior de 2 px y los pasos una numeración amarilla. No hay texturas de papel, clips ni líneas punteadas.
- Sin ilustraciones: la fotografía será el lenguaje principal y las ilustraciones quedarían como apoyo.

## 6. Iconografía

`lucide-react`, trazo lineal único. Etiquetas visibles; los botones solo de icono llevan `aria-label`. Sin emojis como iconos de navegación. No hay iconos junto a cada frase.

## 7. Componentes del sistema (`src/styles/fiao-system.css`)

Botones `fx-btn` (`--primary`, `--secondary`, `--quiet`, `--accent`, `--lg`) y `fx-icon-btn`; insignias de estado `fx-badge` (`--ok`, `--warn`, `--bad`, `--info`); shell (`fx-shell`, `fx-side`, `fx-top`, `fx-nav-item`, `fx-drawer`, `fx-tooltip`);
sitio público (`fx-site`, `fx-section`, `fx-feature`, `fx-steps`, `fx-faq`, `fx-photo`, `fx-footer`); demostración (`fx-frame`, `fx-demo`). Los diálogos, selectores y menús siguen siendo los componentes Radix/shadcn que ya existían.

## 8. Movimiento

Estático por defecto. Transiciones de 150 ms para color y fondo, y el cajón entra en 160 ms. Se respeta `prefers-reduced-motion`. Sin confeti, sin parallax, sin contadores animados.

## 9. Tono verbal

Se conserva el tono actual: cercano, ordenado, responsable y sin exagerar. Vocabulario: fiado, abono, saldo, cliente, producto. Se distingue lo cobrado, la deuda pendiente, las ventas y los vencidos.
No se inventaron eslóganes ni testimonios. WhatsApp **prepara** el mensaje y la persona decide enviarlo. La web necesita internet; solo la app Android registra cambios sin conexión.
