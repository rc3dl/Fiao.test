# Auditoría UX del estado original

Hallazgos del ZIP original (lectura del código y render aproximado, sin build real; ver `docs/qa/approx-render/README.md`).
Cada hallazgo indica qué hizo la preview.

## Navegación y estructura

| Hallazgo | Qué hizo la preview |
|---|---|
| Las siete páginas autenticadas montan cada una su propio `Navbar`, `main` y `Footer`: el esqueleto se repite y no hay un shell. | `WebShell` como layout route: barra lateral + cabecera de contexto + contenido. `Navbar` y `Footer` no dibujan nada dentro del shell. Las rutas no cambian. |
| La barra roja en píldora mezcla enlaces de sección con acciones globales (campana, tutorial, idioma, tema, perfil). | Secciones en la barra lateral; acciones globales en la cabecera. |
| Seis enlaces de ancla en el encabezado público (Inicio, Cómo funciona, Funciones, Android, Instalar app, Preguntas). | Cuatro: Qué es FIA'O, Funciones, Cómo funciona, Ayuda; más idioma, Iniciar sesión y un CTA. |

## Identidad y saturación

| Hallazgo | Qué hizo la preview |
|---|---|
| El fondo de página es el rojo #B91C1C en toda la zona de trabajo, con títulos blancos y tarjetas crema. | En la web el fondo de trabajo es crema; el rojo queda para botones primarios, enlaces y foco. Android conserva su rojo. |
| La landing tenía dos bloques de rojo (hero y cierre) y decoración: círculos con desenfoque, degradados, tarjetas flotantes, etiquetas en mayúsculas, iconos junto a cada frase. | Sin degradados, desenfoques ni flotantes. Un solo recurso gráfico propio (el resaltador). |
| Más de siete bloques en la landing y contenido repetido: chips del hero igual que las funciones; sección Android, guía de instalación y preguntas hablaban de lo mismo. | Siete secciones; funciones en cuatro grupos; la guía de instalación pasa a ser una pregunta frecuente. |
| El mapa demostrativo era la segunda sección, pero no demuestra una función real; usa emojis como marcadores. | Se conserva sin tocar su código, detrás de un botón y con carga diferida, rotulado como puntos ilustrativos. |

## Maqueta del teléfono (`PhoneMockup`)

- Nombres con erratas o repetidos ("Jonn Perez", "Pedro Buiz", "Pedro Puiz"), importes en "$" junto a "B/.", "Good morning, John" sin traducir y un total (B/. 1,240.50) que no coincidía con la lista.
- Un avatar cargado desde un servidor de terceros (static.vecteezy.com).
- **Preview:** datos de demostración coherentes (la suma de los saldos es el total), todo en B/., textos con las claves de traducción reales y sin imágenes de terceros. La pantalla reproduce la estructura de `MobileDashboard`.

## Accesibilidad

| Hallazgo | Estado |
|---|---|
| `--text-faint` (#9A8F7A) sobre blanco: 3.19:1, no llega a 4.5:1. Se usa para metadatos y estados vacíos. | Corregido en la web (#6F6659, 5.64:1). **Sin cambios en Android** (queda por debajo de AA). |
| Los campos propios de las páginas usan el borde crema (1.25:1), por debajo del 3:1 de WCAG 1.4.11. | Corregido en el espacio de trabajo con un contorno de 3.9:1. Los campos de las pantallas de acceso usan el token `--input` ya alineado. |
| No hay enlace para saltar al contenido. | Añadido en el shell ("Saltar al contenido"). |
| Las navegaciones no tienen etiqueta propia. | Etiquetas únicas: "Navegación principal" y "Ayuda y configuración". |

## Responsive

- **Clientes en móvil web desbordaba** (491 px de ancho a 390 px): el panel con la tabla no podía encogerse. Corregido: los hijos de cuadrícula pueden encogerse y la tabla se desplaza dentro de su propio contenedor.
- El barrido de 320 a 1920 px no encontró más desbordes horizontales en la preview (ver `docs/QA-report.md`).

## Textos

- Las pestañas de Productos ("Inventory", "Register Fiado Sale") se pintaban sin traducir en español; la clave "purchase" no existía ("1 purchase").
- La frase de poco stock se leía "2 productos tienen con pocas existencias". Se ajustaron dos valores del diccionario ("producto está", "productos están"). Esta frase también aparece en el dashboard de Android.

## Recursos de terceros en tiempo de ejecución

- Google Fonts (Poppins) desde `index.html`: no se toca (archivo fuera de alcance).
- MapLibre desde unpkg al abrir el mapa: el componente no se toca; ahora solo se carga si se abre el mapa.
- Avatar de vecteezy en la maqueta: eliminado.
