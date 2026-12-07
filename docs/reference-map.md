# Mapa de referencias (PREVIEW de remodelación)

Cada decisión visual importante de la preview se puede rastrear hasta una referencia abierta o hasta un activo de FIA'O que ya existía.
Regla de la adenda v1.1: referencia primero, creatividad libre nunca. Donde no hay referencia aplicable se conservó el patrón
que ya tenía FIA'O y la duda queda anotada en la sección "Dudas documentadas".

Las referencias se abrieron el 6 de diciembre de 2026 (búsqueda y lectura de las páginas oficiales). No se instaló ninguna biblioteca
de terceros y no se copió ningún logotipo, color, ilustración ni texto de esas marcas.

## Referencias consultadas

| ID | Referencia | URL abierta | Qué se extrajo |
|---|---|---|---|
| R5 | Atlassian Design System · Navigation system, layout | https://atlassian.design/components/navigation-system/layout/usage | Zonas: barra superior, navegación lateral (cabecera fija, cuerpo con scroll, pie fijo; colapsable) y contenido principal. Los huecos se ordenan en el DOM como banner, barra superior, lateral y principal, porque eso fija el orden de tabulación y de lectura. Cada navegación lleva una etiqueta única y con significado, sin repetir el rol. |
| R5 | Atlassian Design System · Layout (API) | https://atlassian.design/components/navigation-system/layout/code | Estructura de la barra superior en inicio / centro / fin; la lateral en cabecera / cuerpo / pie. |
| R5 | Atlassian Design System · Page layout (accesibilidad) | https://atlassian.design/components/page-layout/usage | Etiquetas basadas en la función ("Proyecto actual"), no en la posición ("Navegación izquierda"); enlace para saltar al contenido en toda página con navegación; textos del enlace traducidos. |
| R5 | Atlassian · Migration guide (reparto de responsabilidades) | https://atlassian.design/components/navigation-system/migration-guide | La barra superior es para acciones globales (ayuda, notificaciones, ajustes, perfil); la lateral, para moverse entre secciones de la aplicación. |
| R2 | Shopify Polaris · Index table | https://polaris-react.shopify.com/components/tables/index-table | Filas escaneables con la celda principal como enlace, columnas numéricas alineadas a la derecha, tono por estado, paginación en listas largas, variante condensada en pantallas pequeñas (tarjetas). Las acciones masivas no se copian. |
| R-S | Stripe Dashboard · Search | https://docs.stripe.com/dashboard/search | Búsqueda operativa por criterios concretos (nombre, estado...) y resultados mientras se escribe. No se añade paleta de comandos global. |
| R6 | Android Developers · Adaptive layouts | https://developer.android.com/develop/ui/compose/layouts/adaptive | Navegación adaptativa por clase de tamaño de ventana: barra inferior en compacto, rail en medio, panel en expandido. |
| R6 | Android Developers · Window size classes | https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes | Umbrales de las clases de tamaño (compacto, medio, expandido). |
| R15 | Radix Primitives · Introducción y accesibilidad | https://www.radix-ui.com/docs/primitives/overview/accessibility | Primitivas sin estilo con foco gestionado, teclado y roles WAI-ARIA. |
| R3 | Monzo · "We've had a little makeover" | https://monzo.com/blog/weve-had-a-little-makeover | Revisar primero los códigos de marca y conservar el símbolo reconocible; fotografía cálida, humana y con luz natural; coherencia web y app. |
| R1 | Nubank · Nu Brand System | https://building.nubank.com/nu-brand-system/ | Convertir la identidad en un sistema modular y documentado (logotipo, color, tipografía, recursos), con consistencia entre plataformas. |
| R4 | Mercado Pago · Logo oficial | https://www.mercadopago.cl/mp/logo-oficial | Versiones del logotipo, área de protección, tamaño mínimo y fondos permitidos como disciplina de uso. |

No se abrieron en esta sesión (conocimiento general, se citan solo por nombre): WCAG 2.2 (criterios 1.4.3, 1.4.11, 2.5.8) y las licencias de Pexels y Unsplash.
La licencia de cada fotografía debe leerse en el momento de descargarla; todavía no hay ninguna (ver `docs/brand-assets.md`).

## Mapa por pantalla

| Pantalla o pieza | Referencia | Patrón que se toma | Se reproduce de cerca | Se adapta a FIA'O | Elemento de marca que NO se copia |
|---|---|---|---|---|---|
| Shell web autenticado (`WebShell`) | R5 Atlassian | Barra superior de 56 px + lateral (cabecera, cuerpo, pie) + contenido; orden de DOM; etiquetas únicas; enlace de salto | Zonas, jerarquía, orden de tabulación, enlace "Saltar al contenido" | Navegación con las 5 secciones de FIA'O; Ayuda y Configuración en el pie lateral por indicación del PDF (Atlassian las pone arriba); pestaña activa amarilla porque así la describe el tutorial | Logotipo, colores y tipografía de Atlassian |
| Modos del shell (completo, rail, cajón) | R6 Android + R5 | Cambiar de patrón según el ancho en vez de estirar el móvil | Menú persistente en pantalla ancha, rail de iconos en intermedia, cajón en pequeña | Umbrales 1024 px y 1280 px (el de 1024 coincide con `DESKTOP_MIN_WIDTH` del tutorial) | Barra inferior de Android: se queda solo en la app nativa |
| Cajón y tooltips del rail | R15 Radix | `Dialog` (foco atrapado, Escape, retorno de foco) y `Tooltip` | Comportamiento y teclado de Radix | Estilo propio con tokens | Ninguno (paquetes ya instalados) |
| Tabla de Clientes | R2 Shopify Index table | Filas escaneables, importes a la derecha, estado en texto, acción por fila | Estructura de la tabla ya existente; se alinea el saldo a la derecha | Sin acciones masivas ni paginación nueva | Estilo visual de Polaris |
| Tabla de Productos (escritorio) | R2 Shopify Index table | Producto con miniatura y categoría, precio y existencias numéricos a la derecha, estado de poco stock en texto | Columnas y alineación | Acciones Editar y Quitar que ya existían; Android conserva su cuadrícula | Estilo visual de Polaris |
| Transacciones de Informes | R2 Shopify Index table | Importe alineado a la derecha | Alineación | Mismos cálculos y exportaciones | Estilo visual de Polaris |
| Búsqueda por pantalla | R-S Stripe Search | Buscar por criterios concretos dentro de cada listado | La búsqueda por nombre o teléfono que ya existe | No se añade búsqueda global ni atajos | Estilo visual de Stripe |
| Logotipo (`BrandLogo`) | R4 Mercado Pago | Altura mínima, área de protección, fondos permitidos | Disciplina de uso | Valores medidos con los archivos reales (ver `docs/brand-sheet.md`) | Símbolo y paleta de Mercado Pago |
| Hoja de marca y tokens | R1 Nubank | Sistema modular documentado; color de marca escaso y reservado | Estructura de la hoja | Tokens semánticos propios sobre rojo, amarillo y crema existentes | Morado y recursos de Nu |
| Fotografía (casilla del hero) | R3 Monzo | Fotografía cálida y humana como lenguaje principal | Criterios de selección | Comerciantes y tiendas de Panamá; sin fotos todavía | Coral, tipografía, logotipo e ilustraciones de Monzo |
| Landing en siete secciones | Sin referencia concreta en la guía | Se conserva el patrón existente de `Home.jsx` (hero en dos columnas, funciones, pasos, preguntas con `<details>`) consolidado | Textos existentes | Se funden el bloque Android y la guía de instalación en preguntas frecuentes y en el cierre | — |
| Demostración del producto | PDF §9 | Maqueta fiel con datos de demostración coherentes | Etiquetas reales de la aplicación | Franja de cifras y listas igual que el Dashboard nuevo | — |
| Dashboard | PDF §11.1 y §H | Cifras con contexto y listas en vez de mosaico de tarjetas | Definiciones, consultas y orden existentes | Una franja de cuatro cifras, "A quién cobrar" y "Actividad reciente" en dos columnas | — |
| Acceso (login, registro, recuperación) | Patrón existente de `AuthLayout` | Panel lateral + formulario | Estructura y clases `auth-*` | Se quitan círculos y destellos y los iconos junto a cada frase; tokens de marca | — |
| Páginas legales, 404, Setup | Patrón existente | Misma estructura | Contenido sin cambios | Tokens e identidad nuevos | — |

## Dudas documentadas

1. **Ayuda y Configuración**: Atlassian reserva la barra superior para acciones globales; el PDF pide separarlas como elementos secundarios del menú. Se siguió el PDF (pie de la barra lateral).
2. **Franja de cifras del Dashboard**: ninguna referencia la prescribe; se aplicó la regla del PDF contra los mosaicos de tarjetas conservando las mismas cuatro cifras y definiciones.
3. **Mapa demostrativo**: no demuestra una función real de FIA'O. Se conserva sin tocar su código, detrás de un botón y con carga diferida, rotulado como puntos ilustrativos.
4. **Cifras tabulares**: se pide `font-variant-numeric: tabular-nums`; que Poppins exponga esa característica no se pudo verificar en un navegador real.
5. **Inter** (R12) se evaluó solo en papel: no se adoptó por no haber una referencia que lo justifique ni una mejora demostrada en tablas.
