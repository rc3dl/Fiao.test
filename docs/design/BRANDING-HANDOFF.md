# FIA'O — Brief para un especialista de branding

**Estado: provisional / pendiente de aprobación.** Fecha: 24 de diciembre de 2026.

Lo que aquí se describe está en el producto, pero no es una marca cerrada. Puedes cuestionarlo, salvo lo marcado como «conservar».

## 1. Qué es y para quién

FIA'O es una libreta digital de fiado para pequeños comercios de Panamá. El dueño anota clientes, fiados y abonos, ve quién debe y quién está atrasado, lleva inventario, saca informes y prepara recordatorios por WhatsApp.

- Web y app Android; español e inglés; montos en balboas.
- Lema usado hoy: «Tu libreta de fiados, ahora digital.»
- No es un marketplace ni una fintech de pagos en línea. El cliente paga en persona y la app lo registra.
- Proyecto de recursos limitados, apoyado en planes gratuitos.
- No hay investigación de usuarios, misión ni valores definidos.

## 2. Identidad actual

| Elemento | Hoy |
|---|---|
| Logo | Palabra «FIA'O», letras blancas y O amarilla sobre rojo |
| Rojo | `#B91C1C` |
| Amarillo | `#F9D103` |
| Crema | `#FFFBEB` |
| Carbón | `#2D2926` |
| Tipografía | Poppins (SIL OFL 1.1) |
| Recursos | Aro grande de la «O», puntada de cuaderno, resaltador, píldoras, renglones |
| Composición | Página roja, hoja crema, amarillo para actuar; «lo que se toca es tarjeta, lo que se lee es renglón» |
| Temas | Claro y oscuro cálido |

Detalle y valores: `docs/design/FIAO-BRAND-IDENTITY.md`.

## 3. Problemas detectados y qué se quiere mejorar

Objetivo: que se vea más maduro y propio, sin convertirse en otra marca.

- Dos rediseños anteriores se rechazaron: al quitar el rojo, las píldoras y las tarjetas, la app quedó genérica o apagada.
- Riesgo de parecer una plantilla: estructuras repetidas, tarjetas para todo, texto de más.
- El logo no tiene tamaño mínimo, área de respeto ni archivo maestro en el repositorio.
- No hay reglas para el logo sobre fondos claros; Android usa una versión roja sobre crema no aprobada.
- El nombre aparece como «FIA'O» en la web y «Fiao» en Android.
- Términos que varían: «Fiados» / «Fiados y pagos», «anotar» / «registrar».
- Contraste: el amarillo casi no se distingue sobre crema (1.43:1) y sobre rojo solo sirve para texto grande (4.36:1).
- No hay estilo de fotografía ni de ilustración.

## 4. Límites de cambio

| Categoría | Elementos |
|---|---|
| **Conservar** | Nombre, logotipo, rojo y amarillo como colores centrales, carácter cercano, píldoras y tarjetas, modo oscuro cálido |
| **Puede evolucionar** (con propuesta) | Escala tipográfica, tonos secundarios, puntada y resaltador, uso del aro, iconografía, ilustración, voz, movimiento |
| **No cambiar sin aprobación escrita** | Nombre, logo, símbolo, paleta central, tipografía principal, icono de la app, textos de operaciones con dinero |

## 5. Restricciones del producto

- Tono cercano y confiable; maneja deudas entre vecinos y clientes.
- Se debe leer rápido y en pantallas pequeñas.
- Accesibilidad WCAG AA en claro y oscuro; el color nunca es la única señal.
- Zonas de toque de 44 px o más; respetar movimiento reducido.
- Android: respetar sus convenciones (Atrás, márgenes del sistema, icono adaptativo, splash, widget).
- Sin dependencias ni licencias de pago sin acuerdo previo.
- Sin testimonios, cifras, premios ni funciones inventadas.

## 6. Entregables

**Necesarios**

1. Revisión de la identidad actual con lo que se conserva y lo que se propone.
2. Uno o dos caminos de concepto visual sobre pantallas reales (portada, panel, fiados), antes de cerrar.
3. Logo formalizado (versiones, mínimo, área de respeto, usos incorrectos), sin sustituirlo sin aprobación.
4. Paleta con roles y contraste, en claro y oscuro.
5. Tipografía y jerarquía.
6. Recursos gráficos e iconografía.
7. Guía de uso breve y adaptación a web, Android (icono, splash, avisos, widget) y favicon.

**Opcionales (solo si el usuario los encarga aparte)**

- Estrategia, posicionamiento, público y valores, con investigación.
- Rediseño de logo o símbolo.
- Ilustración o fotografía propias.
- Guía de voz, piezas para redes o impresas, animación de marca.

## 7. Cómo entregar

| Tema | Requisito |
|---|---|
| Editables | Archivo de diseño (Figma u otro acordado) y vectores maestros |
| Exportaciones | SVG y PNG; icono adaptativo de Android y vector drawable; favicon |
| Licencias | Lista de tipografías, iconos e imágenes con licencia y origen; cesión de derechos por escrito |
| Tokens | Nombres y valores HEX por tema, compatibles con las variables de `src/index.css` y `fiao_colors.xml` |
| Interfaz | Ejemplos de pantallas reales en claro y oscuro, móvil y escritorio |
| Handoff | Radios, sombras, espaciado, estados y movimiento con duración y curva |

El logo actual está en `public/` (SVG y PNG). Las capturas se generan desde la app; no hay un juego guardado.

## 8. Preguntas abiertas para el usuario

1. ¿Cuál es el nombre oficial y cómo se escribe en Android?
2. ¿Quién hizo el logo y de quién son los derechos? ¿Existe el archivo original?
3. ¿Quieres solo formalizar la identidad o también explorar cambios en el logo?
4. ¿Cómo describirías a los comerciantes que la usan? ¿Se puede hablar con algunos?
5. ¿Qué quieres que sienta un comerciante al abrir FIA'O?
6. ¿Hay marcas o apps que te gusten o que quieras evitar?
7. ¿Qué presupuesto y plazo hay?
8. ¿Se necesitan piezas fuera de la app (impresos, redes, rótulos)?
9. ¿La marca se usará fuera de Panamá?
10. ¿Quién aprueba la entrega final?

## 9. Regla de aprobación

Nada se aplica al producto sin aprobación del usuario. Si se aprueba tu guía, sustituye al manual provisional como fuente de verdad.
