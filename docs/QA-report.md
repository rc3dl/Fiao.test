# Informe de QA de la preview

Fecha: 6 de diciembre de 2026. **Qué se pudo y qué no.** El entorno de trabajo no tenía acceso a internet y el ZIP no incluye `node_modules`, así que no se pudo
ejecutar `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` ni abrir la aplicación real contra Supabase. Cada criterio está marcado PASS, FAIL o NOT TESTED;
"PASS" significa que se comprobó con lo indicado en la columna de evidencia, no que se haya probado en el producto real.

## Resumen

| Comprobación | Resultado |
|---|---|
| `npm test` en el ZIP original (línea base) | PASS: 82 de 82 (ejecutado sin red con `node --test tests/*.test.mjs`) |
| Tests de la preview | PASS: 90 de 90 (82 existentes + 8 de `tests/preview-contracts.test.mjs`) |
| `npm run lint` · `npm run typecheck` · `npm run build` | NOT TESTED (original y preview) |
| Revisión estática de `src` con esbuild (sintaxis JSX, imports, exports, imports sin usar) | PASS: sin errores. Cuatro avisos de "import sin usar" también salen en el original y son falsos positivos de la comprobación (se usan con `...funcion()` o dentro de un spread) |
| Contraste WCAG 2.2 AA de los tokens (claro y oscuro) | PASS: 34 de 34 pares (`node scripts/contrast-check.mjs`) |
| Archivos protegidos idénticos al original | PASS: 124 de 124 por SHA-256 |
| Barrido visual aproximado | PASS: 308 comprobaciones, 0 desbordes horizontales, 0 errores de ejecución, 0 páginas vacías |
| Capturas del build real | NOT TESTED (pendiente) |

## Cómo se hizo el barrido visual (y sus límites)

14 pantallas (landing, login, registro, privacidad, términos, 404, setup, dashboard, clientes, fiados, productos, informes, perfil, contacto) × 9 anchos
(320, 360, 390, 430, 768, 1024, 1280, 1440 y 1920 px) × español e inglés en modo claro, y 390 y 1440 px en modo oscuro.
Se compiló el CSS con Tailwind v4 (el proyecto usa v3, con las capas aplanadas para imitarlo) y se sustituyeron las librerías por piezas mínimas.
Por tanto: **sirve para detectar desbordes y errores de composición, no demuestra fidelidad visual, ni el comportamiento de Radix, Recharts, Supabase o Capacitor.**
Los gráficos salen vacíos y los iconos como cuadrados. Los datos son inventados. Detalle en `docs/qa/approx-render/README.md`.

## Criterios de aceptación (PDF §17)

### Identidad y comunicación

| Criterio | Estado | Evidencia o motivo |
|---|---|---|
| Documento breve de identidad (logo, paleta, tipografía, fotografía, recursos, iconos, tono) | PASS | `docs/brand-sheet.md` |
| El rojo y el amarillo se reconocen como FIA'O sin saturar | PASS | Render aproximado: fondo crema, rojo en botón primario, enlaces y foco; amarillo en pestaña activa, numeración y resaltador |
| Fotos con licencia y fuente registradas, resolución, recorte responsive y alt | FAIL | No hay fotografías: sin red no se pudieron descargar y el PDF prohíbe generarlas. El hero funciona sin foto. Ver `docs/brand-assets.md` |
| La landing explica el producto y muestra móvil y escritorio con capturas fieles | NOT TESTED | Hay maquetas fieles por construcción (mismas etiquetas, estructura y cifras con datos de demostración), no capturas del producto real; falta compararlas con el build |
| Sin testimonios ni métricas inventadas ni afirmaciones sin respaldo | PASS | Revisión del texto de `Home.jsx`; los datos de las maquetas están rotulados como demostración; WhatsApp "prepara" el mensaje; la web necesita internet |

### Producto y navegación

| Criterio | Estado | Evidencia o motivo |
|---|---|---|
| Todas las rutas actuales siguen abriendo | NOT TESTED | Prueba estática de que `App.jsx` conserva las 16 rutas y de que el menú solo apunta a rutas existentes; las 14 pantallas se renderizan sin errores en el entorno aproximado |
| Login, registro, OTP, recuperación, setup, cierre de sesión y perfil funcionan | NOT TESTED | La lógica (`contexts`, `api`) es idéntica al original; solo se cambió la presentación |
| Crear cliente, editar o archivar, fiado, abono, producto y venta fiada | NOT TESTED | Sin cambios en `src/lib/credit.js` ni `src/api/`. La tabla de Productos reutiliza los mismos manejadores (`setModal`, `remove`) |
| Informes conservan filtros, periodo, exportación PDF y Excel | NOT TESTED | `reports.js` y la exportación sin cambios; solo cabecera, borde de tarjeta y alineación del importe |
| WhatsApp abre el flujo manual correcto | NOT TESTED | Código sin cambios |
| Modo oscuro y traducciones es/en completos en las pantallas tocadas | PASS | Render en oscuro (390 y 1440 px) e inglés; el test de paridad de traducciones pasa; los 9 textos nuevos de navegación existen en ambos idiomas |
| Android conserva sus flujos nativos (dock, Más, sync, cola offline, conflictos, notificaciones, actualizador, safe areas) | NOT TESTED | Sin dispositivo. `src/native`, `src/offline`, `src/api` y `src/contexts` son idénticos al original; el shell no se monta en Android (prueba estática); el CSS nuevo cuelga de `html:not(.is-native)` o de clases `fx-` |

### Calidad técnica

| Criterio | Estado | Evidencia o motivo |
|---|---|---|
| `npm test`, lint, typecheck y build pasan | NOT TESTED (parcial) | Solo `npm test` se pudo ejecutar: PASS 90 de 90. Falta el resto |
| Sin errores de consola críticos ni peticiones a imágenes de terceros | NOT TESTED (parcial) | Sin errores de ejecución en 308 renders y prueba estática de que el sitio público y los componentes de marca no enlazan imágenes externas. No se revisó la consola de un navegador real |
| No se tocaron reglas financieras, SQL, Auth, motor offline ni configuración productiva | PASS | 124 archivos protegidos idénticos por SHA-256; sin dependencias nuevas |
| Capturas revisadas a 360, 390, 768, 1024, 1280, 1440 y 1920 px | FAIL | No hay capturas reales. Se revisó el desborde a los 9 anchos y se guardaron capturas aproximadas a 390, 768, 1024, 1440 y 1920 px |
| Sin overflow, texto truncado, botones sin función, overlays imposibles de cerrar, imágenes estiradas ni contraste insuficiente | NOT TESTED (parcial) | Overflow: PASS (0 en 308). Contraste de tokens: PASS. Botones sin función: PASS por revisión estática. Texto truncado y cierre de overlays (Radix real): sin comprobar. Imágenes estiradas: no aplica, no hay fotos |

## Hallazgos corregidos durante la revisión

- Los botones `fx-btn` no se ocultaban con `hidden` (el `display` de la clase ganaba): corregido con `:where()`.
- **Clientes desbordaba en móvil web ya en el original** (491 px a 390 px) y **Setup también** (395 px): corregido en la preview.
- El anillo de foco se dibujaba dentro de los campos con icono (el `input` tiene `outline-none`): ahora se dibuja en el contenedor del campo.
- Se recuperó la consulta de releases del `Home` original (el `select` y el filtro `published` deben quedar idénticos).

## Riesgos y huecos conocidos

1. `:has()` se usa para alinear a la izquierda los títulos centrados y para el foco de campos compuestos. Funciona en Chrome 105+, Safari 15.4+ y Firefox 121+; en navegadores anteriores los títulos siguen centrados y el campo compuesto queda sin anillo (como en el original).
2. La conversión del CTA amarillo a rojo en el espacio de trabajo depende de cómo el navegador serializa el color en línea (`rgb(249, 209, 3)`); se comprobó solo en Chromium.
3. El contorno de 3:1 de los campos solo se aplica dentro del espacio de trabajo; Setup y las páginas públicas conservan el borde crema. `--text-faint` en Android sigue en 3.19:1.
4. No se ha verificado que Poppins exponga cifras tabulares.
5. `npm run typecheck` (checkJs) no se ejecutó; el código nuevo evita tipos complejos, pero no hay garantía hasta correrlo.
6. `import.meta.glob` de `BrandPhoto` requiere Vite 5 o superior (el proyecto declara Vite 8).

## Cómo completar la verificación

```
npm ci
npm test
npm run lint
npm run typecheck
npm run build
node scripts/contrast-check.mjs
npm run dev
```

Con `npm run dev` y datos ficticios, capturar landing, login, dashboard, clientes, fiados, productos, informes y perfil en 360×800, 390×844, 430×932, 768×1024, 1024×768,
1280×800, 1440×900 y 1920×1080, en claro y oscuro y en español e inglés. Comprobar a mano: tutorial completo, cajón con teclado (Tab, Escape y retorno del foco), tooltips del rail,
creación de cliente, fiado, abono y venta fiada, exportaciones y el flujo de WhatsApp. En un teléfono Android: dock, hoja "Más", sincronización, conflictos, notificaciones y actualizador.
