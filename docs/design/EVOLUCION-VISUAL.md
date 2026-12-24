# Evolución visual de FIA'O — documento de trabajo

Estado al 24 de diciembre de 2026: **prototipo de portada y dashboard hecho; falta tu visto bueno para extenderlo**. No es el manual de marca (ese es el último paso del plan).

## 1. Punto de partida

- `Fiao.test/main` en `8961ed9`, sin cambios pendientes.
- Dos rediseños anteriores fallaron por lo mismo: quitaron el campo rojo, las píldoras y las tarjetas, y la app quedó genérica (`d292514`, revertido en `444193d`) o apagada (`b527f6a`, la "libreta").

| Rasgo | Decisión |
|---|---|
| Fondo rojo `#B91C1C`, crema `#FFFBEB`, amarillo `#F9D103`, carbón `#2D2926`, Poppins | Conservar |
| Puntada, resaltador, barra en píldora, modo oscuro cálido | Conservar y usar más |
| La "O" amarilla del logo como recurso gráfico | Ampliar (`BrandRing`) |
| De los intentos fallidos: menos texto, barra vencido/total, acciones directas, fecha | Recuperar |
| Página crema o blanca en la app, botones cuadrados, barra lateral | Descartar |

## 2. Diagnóstico

Crítica independiente de un agente (Impeccable, evaluación A: 24/40) más detector y revisión propia (B).

| Prioridad | Problema | Estado |
|---|---|---|
| P1 | El dashboard no tenía "Anotar fiado" ni "Registrar pago" | Resuelto |
| P1 | "4 vencidos" no decía cuánto dinero era | Resuelto (barra vencido / a tiempo) |
| P1 | Créditos entra con el primer cliente alfabético ya elegido: riesgo de cargar a otra persona | Resuelto solo al llegar desde el dashboard |
| P1 | Informes: "Saldos pendientes" excluye lo vencido y contradice al dashboard | Pendiente |
| P1 | Clientes: "Ver detalle" abre edición, sin historial | Pendiente |
| P1 | Venta fiada en móvil: total y cliente quedan al final | Pendiente |
| P1 | No hay forma de anular un movimiento mal anotado (requiere base de datos) | Pendiente, necesita autorización |
| P2 | Portada: mapa ficticio antes que el producto, teléfono dibujado, seis tarjetas iguales, guía de APK sin APK | Resuelto |
| P2 | Créditos: fiado y abono compiten; la columna derecha repite el dashboard | Pendiente |
| P3 | Accesos rápidos que repetían la barra, saludo largo, pie enorme dentro de la app | Resuelto |
| P3 | "Créditos" en la barra y "Fiados y pagos" en la página | Pendiente de decidir |

## 3. Dirección

**Lo que se toca es tarjeta; lo que se lee es renglón.** Lo accionable va en tarjeta blanca o píldora; los movimientos, en renglones con puntada.

- Una cifra manda por pantalla y lleva el resaltador.
- Se enseña el producto real: el teléfono de la portada es el componente `MobileDashboard` con datos de ejemplo y las reglas de `lib/credit.js`. Si la app cambia, la portada cambia.
- Superficies de la portada: rojo → blanco → crema → carbón → rojo → crema → rojo.
- Movimiento solo en CSS, por debajo de 300 ms en la interfaz. La barra no se anima: se usa decenas de veces al día. El renglón nuevo de la demo entra en 700 ms marcado en amarillo, para que se vea qué cambió. Se respeta el movimiento reducido.

| Antes | Después | Por qué |
|---|---|---|
| Tarjetas dentro de tarjetas en toda la app | Tarjeta solo si se toca | Se distingue qué es accionable |
| Píldoras inactivas teñidas de amarillo sobre rojo | Fondo transparente | Quedaban marrones y competían con la activa |
| Teléfono dibujado a mano | Pantalla real a escala | No envejece ni promete lo que no hay |
| Seis tarjetas de icono, título y párrafo | Cuatro muestras en superficies distintas | Enseñar antes que explicar |

## 4. Componentes externos

Investigados por código y licencia; las demos no se ejecutaron. **No se añadió ninguna dependencia.**

| Necesidad | Candidatos | Decisión |
|---|---|---|
| Composición de la deuda | Tremor CategoryBar (Apache 2.0), shadcn chart (MIT) | Técnica de barra segmentada, propia en `DebtBar` |
| Renglón nuevo | auto-animate (MIT, ~4 kB), Magic UI animated-list (MIT) | CSS: solo entra un renglón |
| Cifra que cambia | NumberFlow (MIT, ~6 kB), React Bits Counter (MIT + Commons Clause) | Probar más adelante si se echa en falta |
| Resaltador a mano | rough-notation (MIT, ~4 kB), Magic UI highlighter | Se mantiene el resaltador de FIA'O |
| Marco de teléfono | Magic UI android (MIT) | Marco propio: su `foreignObject` escalado puede fallar en Safari |
| Indicador de navegación | Motion Primitives, React Bits PillNav, Aceternity tabs | Descartados: sin animación en la barra |

Animate UI y Aceternity se descartan además por depender de `motion` y venir en TSX. Cult UI no se evaluó.

## 5. Android: hallazgos previos

Lectura estática de un agente. La auditoría y la decisión de arquitectura (etapa 7) no están hechas.

| Hallazgo | Comprobación |
|---|---|
| Con dos fallos seguidos del servidor, un abono puede enviarse antes que su fiado (`src/offline/engine.js:152`) | **Reproducido** con el motor y un servidor simulado |
| El retorno de Google acepta tokens sueltos en el enlace; un enlace ajeno podría iniciar otra sesión (`src/lib/oauthReturn.js`) | Confirmado leyendo el código; no se probó en un teléfono |
| El recordatorio "diario" se programa una sola vez (`src/native/notifications.js:59`) | Confirmado leyendo el código |
| Reintentar borra la operación antes de guardar la nueva (`src/offline/engine.js:290`) | Confirmado leyendo el código |
| Exportar PDF/Excel puede no descargar dentro del APK; el teclado puede tapar campos | Sin confirmar: requiere un teléfono |

`MobileDashboard` cambió: encabezado con el negocio y la fecha, barra vencido / a tiempo, y tocar a un deudor abre su cobro. Es React dentro del WebView; no se ha probado en un APK.

## 6. Herramientas usadas

| Herramienta | Uso real |
|---|---|
| Impeccable | Invocada: crítica inicial, detector antes y después. La segunda revisión sobre las capturas la hizo quien implementó, no un agente independiente |
| Components | Invocada; búsqueda delegada en un agente Sonnet |
| emil-design-eng | Invocada; aplicada a movimiento y estados |
| mobile-native, compose-expert | No invocadas todavía (etapas 7 y 8) |
| android-widget-builder | No aplica: hace widgets para la app de Claude, no para este APK |

El detector deja un aviso anterior a este trabajo: el rebote de `.fiao-tab` en Android.

## 7. Qué sigue

1. Tu visto bueno a la portada y al dashboard.
2. Extender por grupos: créditos, clientes, productos, informes, perfil y acceso.
3. Auditoría y arquitectura Android, y después sus entregas.
4. Pruebas finales y manual de marca.
