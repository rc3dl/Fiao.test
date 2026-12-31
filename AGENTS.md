# AGENTS.md — FIA'O

## Proyecto

FIA'O es una aplicación para pequeños comercios de Panamá: clientes, fiados/créditos, pagos, productos/inventario y reportes. Existe como web (GitHub Pages) y como app Android (Capacitor) que comparten el mismo código.

Empieza por `README.md` (instalación, variables de entorno, despliegue y Android).

Antes de tocar interfaz, estilos, recursos o componentes, lee `docs/design/FIAO-BRAND-IDENTITY.md` y `docs/ALCANCE-APROBADO-FIAO.md`. La dirección visual A — «Libreta viva» — está aprobada; el manual recoge los tokens y el estado técnico observado, no convierte cada detalle histórico en una decisión inmutable.

## Arquitectura

- Frontend: React + Vite (JavaScript/JSX), Tailwind, TanStack Query, React Router.
- Backend: Supabase (autenticación, base de datos, RPC). No es un proyecto Base44.
- Android: Capacitor 8 más algo de Kotlin. Identificador `com.fiao.panama`. Detalle en `docs/design/ANDROID-ARQUITECTURA.md`.

```
src/
  api/        acceso a Supabase (supabaseClient, authClient y un *Api.js por área)
  contexts/   sesión, idioma y tema
  lib/        reglas de negocio y utilidades (funciones puras); env.js lee las variables VITE_
  tour/       tutorial: práctica, consejos de primer uso y ayuda de cada página
  native/     SOLO Android: barra inferior, botón atrás, pantallas móviles, puente con Kotlin
  offline/    SOLO Android: copia local, cola de cambios y motor de sincronización
  components/ una carpeta por área; shared/ son las piezas comunes y ui/ el kit de shadcn
  pages/      una pantalla por archivo
```

## Web y Android

- Todo lo exclusivo de Android cuelga de `IS_NATIVE` (`src/native/useIsNative.js`) o de la clase `html.is-native` (bloque final de `src/index.css`). En el navegador `IS_NATIVE` es `false`.
- No cambies la versión web para resolver algo propio de Android.
- Google no permite iniciar sesión dentro de un WebView. En Android, Google usa el selector de cuentas del sistema (`src/native/googleAuth.js`) y los demás proveedores abren el navegador del sistema y regresan por `com.fiao.panama://auth` (`authClient.loginWithProvider` y `src/native/native.js`). Ese enlace debe estar en las Redirect URLs de Supabase.
- Notificaciones en Android: la campana está en la barra superior y `src/native/notifications.js` programa un recordatorio local diario (9:00) con los mismos avisos. WhatsApp se abre con `src/native/openExternal.js`.
- En Android la barra superior (`src/native/MobileTopBar.jsx`: logo, indicador de sincronización, avisos y perfil) va pegada arriba, y la navegación es la barra inferior (`src/native/BottomDock.jsx`). Las barras del sistema quedan visibles (`SystemBars` en `capacitor.config.ts`).
- El código Kotlin está en `android/app/src/main/java/com/fiao/panama/`: arranque, widget, compartir archivos, vibración y actualización. El único puente propio es el plugin `Fiao` (`puente/FiaoPlugin.kt`) ↔ `src/native/bridge.js`: no pases por él tokens ni datos de clientes. Única excepción: `shareFile`, con un informe o «Guardar mi libreta» que la persona pidió; en la libreta los teléfonos van solo si activa «Incluir teléfonos» (apagado por defecto en Android). El archivo temporal se borra al cerrar sesión y, si tiene más de una hora, al abrir la app.
- La versión de publicación se reduce con R8: un recurso que se pide por nombre va en `android/app/src/main/res/raw/keep.xml`.

## Datos, sin conexión y sincronización (solo Android)

- Todas las lecturas pasan por `readOrLocal(remote, local)` y todas las escrituras por `mutate(spec, legacy)` (`src/offline/index.js`). En la web llaman directo a Supabase (`legacy` / `remote`); en Android usan la copia local y la cola.
- Una escritura nueva debe: tener un `type` conocido, un `record_id` generado en la app (`newId()`), un `group` (el registro del que depende) y su rama equivalente en `apply_sync_op` (`supabase/schema.sql`, sección 14) y en `applyLegacy` y `overlay.js`.
- La cola en IndexedDB es la única fuente de cambios pendientes (no la copies en Kotlin ni en otro almacén). Se escribe con durabilidad `"strict"` (`src/offline/idb.js`): no la quites.
- El motor (`src/offline/engine.js`) y `overlay.js` no importan nada de Supabase ni del navegador: se prueban con `npm test`. Si los cambias, añade o ajusta pruebas.
- Las actualizaciones de la app salen de `api/version.js` y `api/release.js` (Vercel) y de `src/native/updates.js`. La versión de Android sale de `package.json`.

## Escrituras y errores

- Toda alta pasa por `insertOnce` y toda edición por `updateOne` (`src/api/writes.js`). El `id` lo elige la app y es el mismo al reintentar (`src/lib/requestKey.js`): una respuesta perdida no duplica un fiado ni un pago.
- Los errores se convierten en una clave de traducción en `src/lib/apiError.js`. Una pantalla no debe mostrar una lista vacía si los datos no se pudieron leer: usa `QueryState`.
- Las ventanas usan `Modal` o `useDialog` (foco, Esc y desplazamiento).

## Pruebas

- `npm test`: lógica, SQL real en memoria, sincronización y textos. `npm run test:e2e`: navegador contra un Supabase simulado (`tests/support/`). Ninguna usa un proyecto real ni necesita claves.
- Kotlin: con `JAVA_HOME` en un JDK 21, `./gradlew testDebugUnitTest lintDebug` dentro de `android/`.
- Si cambias `supabase/schema.sql`, añade la migración equivalente y su caso en `tests/database.test.mjs`.

## Variables de entorno

Se leen solo en `src/lib/env.js`. Local y Android: `.env.local` (copia `.env.example`). GitHub Pages: secrets del repositorio. `vite.config.js` detiene la compilación de GitHub Actions, de Vercel y de `npm run build:android` si faltan las de Supabase.

## Reglas

1. Revisa `package.json` antes de proponer comandos y comprueba que `package-lock.json` corresponda.
2. No asumas rutas: inspecciona el árbol real.
3. No introduzcas `@base44/*` ni comandos Base44.
4. Usa los módulos de `src/api/`; no dupliques consultas ni lógica de negocio.
5. No cambies el esquema de Supabase, las políticas RLS ni las RPC sin explicar el impacto.
6. No expongas claves ni secretos: nada de `service_role` en el frontend ni en variables `VITE_`.
7. Los textos visibles van en español, inglés, chino simplificado y chino tradicional de Taiwán (`src/lib/translations.js`, `src/lib/translations.zh.js`; en Android, `values*/strings.xml`).
8. Si añades o cambias una pantalla, actualiza las dudas de su ayuda (`src/tour/helpItems.js` y `helpTexts.js`) y verifica que existan sus elementos `data-tour`: pocas dudas por página, con respuestas cortas, y sin elegir a un cliente por la persona. La práctica (`Practice.jsx`, `practiceLogic.js`) no puede importar nada de `src/api/`, `src/offline/` ni `src/native/`: `tests/tour.test.mjs` lo comprueba.
9. Actualiza la documentación si cambia la arquitectura, la configuración o el comportamiento.

## Informe de cambios

Indica el requisito, los archivos tocados, la verificación y los pendientes. Distingue revisión estática de prueba real.


## Guardia de riesgo y protección de la web

- Antes de planificar y después de implementar cualquier cambio que pueda afectar dinero, datos, privacidad, acceso/Auth, seguridad, sincronización, permisos, servicios remotos, firma o distribución, invoca `.claude/agents/guardia-de-riesgo.md` con el plan exacto y luego con el diff completo. Es un revisor independiente, de solo lectura; no implementa, no ejecuta y no sustituye la autorización del usuario.
- Invoca también al guardia para cambios con riesgo de regresión web: rutas, `basename`/Pages, `vercel.json`, configuración Vite/build, variables de entorno, componentes compartidos, estilos globales/tokens, responsive, formularios, navegación, estados de carga/error, exportaciones y dependencias. Que un cambio parezca visual no significa que no pueda romper la web.
- Si el cambio afecta interfaz compartida, comprueba web y Android por separado: no resuelvas Android alterando el navegador. Respeta `IS_NATIVE`, `BASE_URL`, el routing y los límites definidos en este archivo.
- El agente principal ejecuta las pruebas; el guardia solo inspecciona código y evidencia. No presentes la revisión del guardia como prueba de ejecución.
- Para cambios visuales, usa el revisor visual disponible cuando corresponda y aporta capturas Playwright válidas de escritorio y móvil de las páginas realmente modificadas. La revisión visual no sustituye lint, pruebas, build ni al guardia.
- Un solo agente escritor trabaja en `main`; los subagentes investigan o revisan y devuelven hallazgos, sin hacer commits paralelos.
