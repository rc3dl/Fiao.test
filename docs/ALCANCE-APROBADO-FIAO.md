# FIA'O — Alcance aprobado y criterios de trabajo

**Aprobado por el usuario el 25 de diciembre de 2026.**
Las decisiones de producto están aprobadas; ninguna funcionalidad nueva se considera implementada por esta aprobación.

## Entornos

- Desarrollar exclusivamente en `rc3dl/Fiao.test/main`, con un solo agente escritor. Verificar HEAD antes de empezar y antes de commit.
- `rc3dl/Fia-O` es el original: solo lectura para Claude. El usuario copia manualmente los archivos cuando lo decide.
- Supabase real: solo lectura. No modificar Auth, RLS, RPC, datos ni aplicar migraciones.
- GitHub Pages de Fiao.test es el entorno de prueba. No desplegar Vercel/original ni publicar APK o releases.
- Estado fechado al 25-12-2026: Fiao.test/main `c85bc24`, versión 1.0.9; Fia-O/main `0ab5230`, le faltan `ec12ee0`, `bdb8363` y `c85bc24`.
- CI de Fiao.test, run `51747432275`: verify, E2E, build, Android (incluye Lint) y deploy Pages correctos; `build_check` skipped.
- Android conserva React + Capacitor/WebView y módulos Kotlin. El bundle web va dentro del APK: publicar la web por sí sola no actualiza una app instalada.

## Seis funcionalidades aprobadas

1. **Guardar mi libreta.** Copia de respaldo y alternativa de restauración. Definir datos incluidos, privacidad, cifrado, consistencia, validación, compatibilidad y restauración segura. Un PDF de informes no es un backup restaurable.
2. **Hoy toca cobrar.** Usar datos reales y actuales; distinguir pendiente/vencido; respetar FIFO, vencimientos, saldo derivado, zona horaria de Panamá y estados offline/error.
3. **Anotar sin rodeos.** Reducir pasos para fiado y pago, sin quitar validaciones, identificación del cliente, precisión ni prevención de duplicados.
4. **Cuenta clara por WhatsApp.** Resumen privado de la cuenta del cliente. Abrir `wa.me` con texto preparado para revisión y envío manual del comerciante. Nunca enviar automáticamente ni afirmar que FIA'O procesa pagos.
5. **Anular movimientos.** Corrección trazable y enlazada; nunca borrar, sobrescribir ni editar silenciosamente movimientos. Revisar permisos, RLS, FIFO, saldo, auditoría, offline e idempotencia. Diseño/diff obligatoriamente revisados por el guardia. La aprobación no autoriza cambios en Supabase real ni ejecutar migraciones.
6. **Actualización remota de interfaz Android.** Investigar e incorporar, si resulta seguro, actualizaciones pequeñas de UI sin reinstalar cada APK. Firmar y validar bundle, HTTPS, versión, integridad, activación atómica, rollback y funcionamiento offline. No actualizar remotamente reglas financieras, Auth, sincronización, permisos ni código nativo.

## Otras mejoras aprobadas

### Tutorial y correcciones
- Acortar el tutorial, hacerlo sencillo, por pasos, cercano y omitible; mantener español e inglés.
- Explicar por separado monto menor, monto mayor, cliente equivocado, duplicado y otros errores.
- No recomendar asientos inversos genéricos; respetar siempre el historial y las reglas financieras.

### PDF y Excel
- Mejorar el sistema existente; no crear uno paralelo ni duplicar exportaciones.
- Inspeccionar `src/lib/reports.js`, `src/lib/reportExport.js`, `src/lib/xlsxWriter.js` y `src/pages/Reports.jsx` antes de tocarlo.
- PDF: marca, jerarquía, tablas, encabezados repetidos, paginación, números de página y evitar textos/columnas/importes cortados.
- Excel: conservar hojas, mejorar encabezados, anchos, fechas, B/., filtros y consistencia. Evaluar una hoja de cuentas por cobrar por cliente; no dar por aprobada una estructura de columnas sin análisis.
- Ambas: datos reales, paginación completa, distinguir saldo actual de movimientos del período, español/inglés y no alterar cálculos financieros.

### Recursos fotográficos
- Buscar fotografía HD auténtica de comercios panameños y personas chino-panameñas en contextos comerciales, con representación respetuosa.
- Priorizar material propio autorizado o licencias que permitan el uso. No inventar testimonios, clientes, avales ni asociaciones; no presentar imágenes generadas como fotografía real.

## Dirección visual aprobada

**A — «Libreta viva».** Evolución gradual de la identidad actual, no rebranding.
- Conservar rojo `#B91C1C`, amarillo `#F9D103`, crema `#FFFBEB`, carbón `#2D2926`, Poppins, wordmark completo, tarjetas, píldoras, puntada, resaltador y modo oscuro cálido.
- Mantener un producto cercano y reconocible; no convertirlo en plantilla SaaS genérica ni animarlo todo.
- No usar la O amarilla aislada como icono independiente ni el toldo de tienda como motivo visual.
- Movimiento sutil y útil; respetar rendimiento, responsive, accesibilidad y `prefers-reduced-motion`.

## Invariantes

- Saldo derivado = fiados − pagos en céntimos; FIFO; un pago nunca supera la deuda.
- Movimientos históricos inmutables; un cliente con deuda no se archiva.
- RLS por comercio; idempotencia con el mismo ID/clave al reintentar.
- Cola IndexedDB única, ordenada y con `durability: strict`; no duplicarla en Kotlin/Room.
- Venta fiada de inventario todo-o-nada; el precio validado por servidor es la autoridad.
- WhatsApp siempre manual; no enviar automáticamente.

## Guardia y protección web

El revisor es `.claude/agents/guardia-de-riesgo.md`: independiente, solo lectura, no ejecuta pruebas ni aprueba en nombre del usuario.
- Invocarlo antes con el plan exacto y después con el diff completo en cambios financieros, datos, privacidad, Auth, seguridad, sync, permisos, servicios remotos, firma/distribución.
- Invocarlo también en cambios con riesgo de romper web: rutas/base path de Pages, rewrites de Vercel, Vite/build/env, componentes compartidos, CSS/tokens, responsive, formularios, navegación, consultas, estados de carga/error, exportaciones y dependencias.
- El agente principal ejecuta `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`; para Android también `npm run android` y `./gradlew assembleDebug testDebugUnitTest lintDebug` dentro de `android/`. No desactivar Lint.
- Para cambios visuales, capturas Playwright de escritorio y móvil en las páginas modificadas; usar `.claude/agents/impeccable-finish-reviewer.md` cuando aplique. No sustituye al guardia ni a los tests.
- Un solo escritor en main; subagentes revisan/investigan y no hacen commits paralelos.

## Autorizaciones

Autorizado: leer y modificar código y documentación en Fiao.test, ejecutar pruebas locales no destructivas y actualizar Central Brain.
Requiere autorización expresa separada: cambios en Supabase real, Auth/RLS/redirects de producción, migraciones remotas, datos reales, editar/eliminar historial, firma/publicación de APK, releases, despliegue Vercel/original, secretos o acciones irreversibles.

**No escribir en Fia-O. No ejecutar cambios remotos en Supabase. No confundir aprobación con implementación o verificación.**