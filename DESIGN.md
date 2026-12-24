# Diseño de FIA'O: la libreta

FIA'O reemplaza la libreta de fiados de una tienda. La interfaz se comporta como una: tapa roja, papel crema, renglones, y el total resaltado en amarillo. Quien la usa atiende un mostrador, a menudo de pie, con un teléfono modesto y luz de sobra. Lo primero es leer una cifra y anotar sin equivocarse.

## Superficies

| Token | Qué es | Dónde se usa |
| --- | --- | --- |
| `--cover` | Tapa roja | Menú, portada pública y acceso. **Nunca** como fondo de una pantalla de trabajo |
| `--page-bg` | Papel crema | Fondo de todas las pantallas internas |
| `--surface` / `.sheet` | Hoja blanca | Un formulario o una ventana. Una hoja no lleva otra hoja dentro |
| `--surface-alt` | Crema más intenso | Fila al pasar el cursor, fondos secundarios |
| `--rule`, `--border-cream` | Renglón | Separar filas y secciones |
| `--text` como borde inferior | Línea de título | Debajo del título de una sección con lista |

Por defecto el contenido va **directo sobre el papel**, separado por renglones (`.ruled`). Una hoja se gana: agrupa algo que se rellena o se envía.

El tema oscuro usa los mismos nombres con marrones cálidos. No escribas colores sueltos: usa los tokens de `src/index.css`.

## Color con significado

- Rojo (`btn-primary`, `--accent-text`): la acción principal, la pestaña abierta y lo vencido.
- Amarillo (`btn-yellow`, `.marker`): cobrar o abonar, y la cifra protagonista.
- Verde, ámbar y rojo suaves (`--ok-*`, `--warn-*`, `--bad-*`): estados. Siempre con texto; el color solo acompaña.

## Tipografía

- **Poppins** (`font-heading`, 600 y 700): logo, `h1` y `h2`. Nada más.
- **Figtree** (la del `body`): todo lo demás, también las cifras.
- Toda cifra de dinero o cantidad lleva `.fig` (ancho fijo, sin partirse) y va **alineada a la derecha** en listas y tablas.
- Tamaños: `h1` 1.75rem, `h2` 1.125rem, texto 0.9375rem, secundario 0.8125rem. Mínimo 12 px.
- Sin mayúsculas sostenidas, sin etiquetas pequeñas encima de los títulos, sin numerar secciones que no son pasos.

## Una protagonista por pantalla

Cada pantalla tiene como mucho **un** elemento que destaca, y solo uno lleva `.marker`:

| Pantalla | Protagonista |
| --- | --- |
| Inicio | Lo que te deben |
| Créditos | Lo que debe el cliente elegido |
| Clientes | La lista |
| Productos | La lista; al vender, el total |
| Informes | El gráfico |
| Portada | La página de libreta de ejemplo |

## Piezas

- `PageHeader`: título, una línea de contexto y la acción principal. Todas las pantallas internas empiezan así.
- `.btn` con `.btn-primary`, `.btn-yellow`, `.btn-plain` o `.btn-text`. Una sola acción principal por formulario.
- `.field`, `.field-label`, `.field-hint`, `.field-amount`. El borde usa `--field-border` (contraste 3:1).
- `Chip`: filtros y pestañas. `StatusBadge`: estado de una cuenta. `Note`: resultado de una acción. `Modal`: solo para crear o editar algo.
- `RowsSkeleton`, `QueryState`, `QueryNotice`: cargando, sin datos por un error, y datos que no se pudieron actualizar. Un error **nunca** se dibuja como lista vacía ni como cero.
- Estado vacío: una frase que dice qué hacer y el botón para hacerlo.
- Iconos: solo `lucide-react`, con función. Sin emojis ni iconos dentro de cuadros de color como adorno.

Esquinas: 8 px en controles, 10 px en hojas, 12 px en ventanas. Las píldoras quedan para el foco de "saltar al contenido".

## Movimiento

- Solo `transform` y `opacity`, de 120 a 250 ms, con `--ease`. Se anima un cambio de estado, no la llegada a la pantalla.
- **Nada decorativo en el flujo de deuda y pagos.** El importe cambia y ya.
- Las animaciones de entrada usan `backwards`, nunca `both`: si no, dejan fija la posición final.
- Todo respeta `prefers-reduced-motion`.

## Teléfono y escritorio

- Escritorio (≥1024 px): menú lateral; se aprovecha el ancho con columnas y tablas, no con piezas más grandes.
- Celular (web): barra superior con el menú completo y barra inferior con las cuatro pantallas diarias.
- Android: el menú es el de `src/native/`. Lo que solo es de Android cuelga de `IS_NATIVE` o de `html.is-native`.
- Toda zona de toque mide al menos 44 px. En listas estrechas, el importe nunca se corta: se corta el nombre.

## Lo que no hacemos

Degradados, brillos y desenfoques de fondo; tarjetas dentro de tarjetas; rejillas de tarjetas iguales con icono, título y texto; círculos flotantes; textos de relleno. Tampoco se inventan cifras, testimonios ni funciones que la app no tiene.
