# Evolución visual de FIA'O — qué se hizo y por qué

Diciembre de 2026. Partida: `8961ed9`. Implementado en web y Android. El usuario aprobó el 25-12-2026 la dirección A — «Libreta viva»: evolución gradual de la identidad actual, sin rediseño radical.

- Referencia visual/técnica: [manual de identidad](FIAO-BRAND-IDENTITY.md). La dirección A «Libreta viva» está aprobada; algunos detalles secundarios del manual siguen pendientes.
- Android: [arquitectura, estado y pruebas](ANDROID-ARQUITECTURA.md).

## 1. Punto de partida

Dos rediseños anteriores fallaron por lo mismo: quitaron el campo rojo, las píldoras y las tarjetas, y la app quedó genérica (`d292514`, revertido en `444193d`) o apagada (`b527f6a`).

| Rasgo | Decisión |
|---|---|
| Rojo `#B91C1C`, crema `#FFFBEB`, amarillo `#F9D103`, carbón `#2D2926`, Poppins | Conservado |
| Puntada, resaltador, barra en píldora, modo oscuro cálido | Conservado y más usado |
| La "O" amarilla del logo como recurso gráfico | Ampliado (`BrandRing`) |
| De los intentos fallidos: menos texto, barra vencido/total, acciones directas | Recuperado |
| Página crema o blanca en la app, botones cuadrados, barra lateral | Descartado |

## 2. Dirección

**Lo que se toca es tarjeta; lo que se lee es renglón.** Una cifra manda por pantalla y lleva el resaltador. Se enseña el producto real: el teléfono de la portada es el componente `MobileDashboard` con datos de ejemplo.

## 3. Problemas encontrados

| Problema | Estado |
|---|---|
| El dashboard no tenía "Anotar fiado" ni "Registrar pago" | Resuelto |
| "4 vencidos" no decía cuánto dinero era | Resuelto: barra vencido / a tiempo |
| Fiados abría con un cliente ya elegido: riesgo de cargar a otra persona | Resuelto |
| Informes: el saldo pendiente contradecía al dashboard | Resuelto |
| Clientes: "Ver detalle" abría edición, sin historial | Resuelto: una cuenta por cliente |
| Venta fiada en móvil: total y cliente al final | Resuelto: total siempre a la vista |
| Portada: mapa ficticio antes que el producto, teléfono dibujado, seis tarjetas iguales | Resuelto |
| Perfil, Contacto, legales y 404 con relleno y otra forma | Resuelto |
| 77 traducciones sin uso, muchas del texto genérico antiguo | Quitadas |
| Anulación de movimientos | **Aprobada por el usuario**; diseño técnico e implementación pendientes. Debe conservar el historial y esperar revisión del guardia, compatibilidad de migraciones y autorización separada para cualquier cambio remoto |

## 4. Componentes externos

Investigados por código y licencia; las demos no se ejecutaron. **No se integró ninguno**: bastó con la técnica.

| Necesidad | Candidatos | Decisión |
|---|---|---|
| Composición de la deuda | Tremor CategoryBar (Apache 2.0), shadcn chart (MIT) | Barra segmentada propia en `DebtBar` |
| Renglón nuevo | auto-animate (MIT), Magic UI animated-list (MIT) | CSS: solo entra un renglón |
| Cifra que cambia | NumberFlow (MIT), React Bits Counter (MIT + Commons Clause) | Sin animación |
| Resaltador a mano | rough-notation (MIT), Magic UI highlighter | El de FIA'O |
| Marco de teléfono | Magic UI android (MIT) | Propio: su `foreignObject` escalado puede fallar en Safari |
| Indicador de navegación | Motion Primitives, React Bits PillNav, Aceternity tabs | Sin animación en la barra web |

Animate UI y Aceternity se descartan además por depender de `motion`. Cult UI no se evaluó.

Dependencia añadida: `@fontsource/poppins` (SIL OFL 1.1), para que la letra no dependa de internet.

## 5. Herramientas

| Herramienta | Uso real |
|---|---|
| Impeccable | Crítica inicial independiente (24/40) y detector |
| Components | Búsqueda de candidatos |
| emil-design-eng | Movimiento y estados |
| mobile-native, compose-expert | Auditoría y arquitectura Android |
| android-widget-builder | No aplica: hace widgets para la app de Claude |

## 6. Crítica y calidad al cerrar

| Revisión | Resultado |
|---|---|
| Crítica independiente (heurísticas de Nielsen) | 24/40 al empezar → 31/40 al terminar. La hizo otro agente con otra pasada: orienta, no es una medida exacta |
| Pruebas unitarias | 139 pasan |
| Pruebas en navegador (e2e) | 17 pasan |
| Desborde horizontal | 0 en 1440, 768 y 390, claro y oscuro |
| Errores de consola, imágenes sin texto, controles sin nombre | 0 |
| Zoom al 200 % | Sin pérdida de contenido |
| Movimiento reducido (portada y panel) | Ninguna animación en marcha |
| Android | Ver [arquitectura](ANDROID-ARQUITECTURA.md#8-pruebas) |

Corregido en la última revisión: nombres de cliente cortados al elegir la cuenta, zonas de toque pequeñas en acceso, pie y mapa, interruptor apagado poco visible en oscuro, fecha partida en dos renglones.

Sin comprobar: teléfono real, lector de pantalla, estados de error y vacíos en la última crítica, y contraste dentro de los gráficos.

**Visto y no tocado:** los filtros de Informes ocupan tres filas en el teléfono; en el móvil, la lista de WhatsApp de Clientes repite la lista principal.


## 7. Aprobaciones posteriores a esta evolución

El 25-12-2026 el usuario aprobó la dirección visual A — «Libreta viva». Esta aprobación no significa que todo elemento histórico del manual sea inmutable: conserva la identidad reconocible y mejora su ejecución de forma gradual. Se prohíbe utilizar una O amarilla aislada como icono independiente y se desaconseja el toldo de tienda como motivo de marca.

También se aprobaron requisitos de fotografía HD auténtica de comercios panameños y personas chino-panameñas en contextos comerciales, siempre con autorización o licencia adecuada, representación respetuosa y sin testimonios ni hechos inventados.

Las funcionalidades aprobadas se detallan en `docs/ALCANCE-APROBADO-FIAO.md`; están aprobadas como alcance de producto, no registradas como implementadas.
