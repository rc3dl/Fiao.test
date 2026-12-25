# Auditoría integral de FIA'O

**Fecha:** 23 de diciembre de 2026, cerrada el 24 · **Repositorio:** `rc3dl/Fiao.test` · **Rama:** `main` · **Commit auditado:** `444193df87a6945cd7a6eb42c76a339f0831a21d`

## 1. Resumen ejecutivo

FIA'O tiene una base sólida: el dinero se calcula en céntimos, el saldo se deriva de los movimientos, el libro no se puede editar y cada comercio queda aislado por RLS. Lo comprobamos ejecutando el SQL real en un Postgres local, sin un solo cruce entre dos comercios. **No hay hallazgos P0 ni secretos expuestos.**

Los problemas importantes aparecen cuando la red falla: fiados duplicados, sesiones cerradas sin motivo, pantallas en blanco y datos vacíos mostrados como ciertos. Las pruebas existentes no cubrían nada de eso.

| Prioridad | Total | Resueltos | SQL listo, sin aplicar | Parciales | Pendientes |
|---|---|---|---|---|---|
| P0 | 0 | 0 | 0 | 0 | 0 |
| P1 | 16 | 16 | 0 | 0 | 0 |
| P2 | 52 | 42 | 1 | 3 | 6 |
| P3 | 26 | 18 | 1 | 6 | 1 |

**Los 16 hallazgos P1 están corregidos y probados en local.** Nada se ha publicado: los cambios están en una rama aparte, sin despliegue ni cambios en Supabase remoto.

**Lo que más importa ahora:** saber qué migraciones tiene el proyecto real, probar la sincronización en un teléfono y decidir las preguntas de la sección 14.

El estado de cada hallazgo está en la sección 13; los resultados, en la 16; lo aplicado, en la 18. Las secciones 3 a 12 describen el proyecto tal como estaba.

## 2. Alcance, herramientas y limitaciones

**Equipo.** Seis agentes de solo lectura y una coordinación que contrastó y unió los resultados.

| Agente | Responsabilidad |
|---|---|
| A | Arquitectura, rutas, sesión y flujos |
| B | Reglas de dinero, créditos, inventario e informes |
| C | Supabase, RLS, RPC, autenticación y secretos |
| D | Offline, cola, conflictos e integración nativa |
| E | UX, accesibilidad, idiomas y temas |
| F | Pruebas, dependencias, CI y documentación |

**Cómo se comprobó**

- **Lectura del código:** `src`, `api`, `supabase`, `tests`, configuración, CI y documentación.
- **SQL real en local:** `schema.sql` y las migraciones, ejecutados en PGlite (Postgres en memoria) con usuarios sintéticos.
- **Aplicación real en Chromium:** contra un Supabase simulado local con datos inventados y fallos provocados (cortes, 5xx, respuestas perdidas).
- **Medición visual:** 90 capturas (15 rutas, 3 tamaños, 2 temas) con axe-core.
- **Web publicada:** solo páginas públicas, sin iniciar sesión.

**Límites.** No se conectó a Supabase remoto ni se usaron cuentas o datos reales. No se probó en un teléfono ni se compiló un APK. «Android» en este informe significa código nativo leído o simulado.

**Papel del repositorio.** El usuario confirmó (24-12-2026) que `Fia-O` es el oficial y `Fiao.test` sirve para verificar. La documentación de `Fiao.test` decía lo contrario y se ha corregido.

**`Fia-O` está igual de afectado.** Comparado al cierre: su `main` (`9eb3e79`) y el commit auditado comparten 207 de sus 208 archivos. Solo cambian la portada y el mapa de tiendas. Los hallazgos valen también para `Fia-O`, salvo los del mapa, y allí no se ha corregido nada.

## 3. Inventario de módulos y mapa del proyecto

210 archivos versionados, 88 commits en `main`. JavaScript con JSX, sin TypeScript (tipos por JSDoc y `tsc --checkJs`).

| Carpeta | Archivos / líneas | Responsabilidad |
|---|---|---|
| `src/pages` | 16 / 4 278 | Pantallas públicas, de acceso y privadas |
| `src/components` | 22 / 2 226 | Navegación, guardas, mapa, campana, piezas de `ui/` |
| `src/contexts` | 3 / 333 | Sesión, idioma, tema |
| `src/api` | 8 / 650 | Única puerta de las pantallas a Supabase |
| `src/lib` | 21 / 2 108 | Reglas puras: saldos, informes, productos, fechas, exportación, textos |
| `src/offline` | 5 / 948 | Cola, copia local y superposición (solo actúa en Android) |
| `src/native` | 18 / 1 318 | Interfaz e integración de Android |
| `src/tour` | 6 / 1 713 | Recorrido guiado |
| `supabase` | 4 / 1 623 | `schema.sql` y migraciones 001–003 |
| `api` | 2 / 129 | Funciones de Vercel para versiones de Android |
| `tests` | 13 / 1 039 | Pruebas con `node:test` |

Arranque: `main.jsx` → `AuthProvider` → `ThemeProvider` → `LanguageProvider` → `QueryClientProvider` → `BrowserRouter` → `TourProvider` → rutas. `MobileShell` solo se monta en Android. No hay dependencias circulares estáticas (grafo calculado sobre todo `src`).

## 4. Diagramas

### 4.1 Arquitectura

```mermaid
flowchart TB
  subgraph Cliente["Código compartido (React + Vite)"]
    P[Pantallas] --> API["src/api/*"]
    P --> L["src/lib: reglas de dinero, fechas, informes"]
    API --> L
    API --> M{"mutate / readOrLocal"}
    A[AuthContext] --> AC[authClient]
  end
  M -- Web --> SB[supabase-js]
  M -- Android --> E["Motor offline: cola + copia IndexedDB + superposición"]
  E --> SB
  AC --> SB
  subgraph Supabase
    AU[Auth]
    R["PostgREST + RLS por owner_id"]
    F1["RPC register_fiado_sale"]
    F2["RPC apply_sync_op"]
    T["Triggers: límite, pago ≤ deuda, archivado"]
    DB[(Tablas)]
    ST[(Bucket app-releases)]
  end
  SB --> AU & R & F1 & F2
  R --> T --> DB
  F1 --> T
  F2 --> T
  F2 --> LOG[(audit_log)]
  V["Vercel api/version y api/release"] --> R
  GH["GitHub Actions → Pages"] -. publica .-> Cliente
```

### 4.2 Fiado desde la web cuando se pierde la respuesta (línea base)

```mermaid
sequenceDiagram
  actor U as Comerciante
  participant W as Web
  participant S as Supabase
  U->>W: Registrar fiado 5
  W->>S: INSERT sin id
  S-->>S: fila 1 guardada
  S--xW: respuesta perdida
  W-->>U: error, el importe sigue escrito
  U->>W: Registrar otra vez
  W->>S: INSERT sin id
  S-->>S: fila 2 guardada
  Note over S: Deuda duplicada, no se puede borrar
```

### 4.3 Escritura en Android con corte de red

```mermaid
sequenceDiagram
  actor U as Comerciante
  participant E as Motor offline
  participant I as IndexedDB
  participant S as apply_sync_op
  U->>E: Pago 10
  E->>I: guarda la operación (pending)
  E->>S: envía {id, tipo, payload}
  S-->>S: aplica y anota en audit_log
  S--xE: respuesta perdida
  E-->>U: guardado en el teléfono
  E->>S: reintenta con el mismo id
  S-->>E: duplicate
  E->>I: marca applied y refresca la copia
```

### 4.4 Venta fiada desde el inventario

```mermaid
sequenceDiagram
  participant W as Pantalla
  participant R as register_fiado_sale
  participant T as Trigger check_credit_entry
  W->>R: cliente, productos, p_request_id
  R->>R: bloqueo por dueño + clave, ¿ya existe?
  R->>R: bloquea productos, comprueba stock, precio del servidor
  R->>T: INSERT del fiado
  T->>T: bloquea cliente, comprueba límite
  R->>R: guarda detalle y descuenta stock
  R-->>W: id (todo o nada)
```

### 4.5 Comprobación de sesión al abrir (línea base)

```mermaid
flowchart LR
  O[Abrir la app] --> G{getSession}
  G -- sin sesión --> L[/login/]
  G -- con sesión --> U{getUser}
  U -- correcto --> PR{leer perfil}
  PR -- correcto --> C{perfil completo}
  C -- sí --> D[/dashboard/]
  C -- no --> SE[/setup/]
  PR -- falla --> RT[Pantalla con Reintentar]
  U -- "cualquier error, incluida la red" --> SO["signOut global (SES-01)"]
  SO --> BU["Bucle en ruta protegida (SES-04)"]
```

## 5. Rutas, pantallas, permisos y dependencias

| Ruta | Acceso | API | Consulta en caché |
|---|---|---|---|
| `/` | Pública; con sesión → `/dashboard`; en Android → `/login` | `app_releases` | `public-android-release` |
| `/privacy`, `/terms` | Pública | – | – |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Pública | `authClient` | – |
| `/setup` | Sesión | `fetchSettings`, `completeSetup` | `settings` |
| `/dashboard` | Sesión + perfil completo | `fetchDashboard` | `dashboard` |
| `/credit` | Sesión + perfil completo | `fetchLedger`, `addFiado`, `addPayment`, `saveAutoBlock` | `credit` |
| `/products` | Sesión + perfil completo | `fetchProducts`, altas, edición, archivo, `registerFiadoSale` | `products`, `credit` |
| `/clients` | Sesión + perfil completo | `fetchClients`, altas, edición, archivo, `logReminder` | `clients` |
| `/reports` | Sesión + perfil completo | `fetchLedger` | `reports` |
| `/profile` | Sesión + perfil completo | `updateMe`, `fetchSettings`, `saveSettings` | `settings` |
| `/contact` | Sesión + perfil completo | `sendContactMessage` | – |
| `*` | Pública | – | – |

Las rutas profundas funcionan en Pages gracias a `404.html`, que responde con estado HTTP 404 (comprobado en la web publicada); en Vercel hay reescritura. Las claves de caché no incluyen al usuario: el aislamiento depende de `queryClient.clear()`, que funcionó en las pruebas de cambio de cuenta entre pestañas.

## 6. Contratos

### 6.1 Escrituras: pantalla → API → cola → servidor

| Operación | Creador | Datos | Web | Android (`apply_sync_op`) |
|---|---|---|---|---|
| `client.create` | `clientsApi` | name, phone, credit_limit | INSERT `clients` | Rama propia |
| `client.update` / `.archive` | `clientsApi` | ídem / vacío | UPDATE | Conflicto por `updated_at` en update |
| `product.create` | `productsApi` | name, category, price, stock, unit, min_stock, image_url | INSERT `products` | Rama propia |
| `product.update` / `.archive` | `productsApi` | ídem / vacío | UPDATE | Conflicto por `updated_at` en update |
| `credit.fiado`, `credit.pago` | `creditApi` | client_id, amount, description, due_date | INSERT `credit_entries` | Conserva la hora original |
| `sale.fiado` | `productsApi` | client_id, items, due_date, note | RPC `register_fiado_sale` | La misma RPC, id = `record_id` |
| `reminder.log` | `clientsApi` | client_id, message | INSERT `reminders` | Rama propia |
| `profile.update` | `authClient`, `setupApi`, `creditApi` | campos del perfil | UPSERT `profiles` | Usa `auth.uid()` |

Quedan fuera de la cola, a propósito o por omisión: `contact_messages`, la marca del tutorial en los metadatos de Auth y la lectura de versiones.

**Al añadir una escritura nueva** hay que tocar: `src/api`, `applyLegacy` y `getRow` en `offline/index.js`, `overlay.js`, `apply_sync_op` en `schema.sql` **más una migración numerada**, `describeOp.js`, `translations.js`, la pantalla y las pruebas.

### 6.2 Otros contratos

- **Venta:** `register_fiado_sale(p_client_id, p_items, p_due_date, p_note, p_request_id, p_occurred_at)`. Los nombres y la firma del cliente coinciden con el SQL.
- **Lectura paginada:** `fetchAllPages` recorre páginas de 500 y siempre añade un desempate por `id`.
- **Versiones Android:** `GET /api/version` (pública) y `POST /api/release` (con `RELEASE_ADMIN_TOKEN`). `version_code` se calcula desde `package.json`.
- **Entorno del cliente:** solo `src/lib/env.js` lee `VITE_*`.

## 7. Reglas financieras y evidencia

| Regla | Dónde vive | Comprobación |
|---|---|---|
| Se calcula en céntimos enteros | `credit.js`, `products.js`, `reports.js` | Lectura y pruebas |
| Saldo = fiados − pagos, nunca se guarda | `computeClientStats`; triggers de `schema.sql` | SQL real en Postgres local |
| Los pagos cubren primero lo más antiguo (`created_at`, luego `id`) | `credit.js` (dos veces), `reports.js` | Las tres versiones coinciden en 1 500 historiales aleatorios |
| Vencido = resto de fiados con fecha límite pasada, hora de Panamá | `credit.js`, `businessDate.js` | Pruebas; la vista `client_balances` no lo cumple (DB-07) |
| Un pago no supera la deuda | Pantalla y trigger | Rechazado por SQL real |
| Con bloqueo activo no se pasa del límite | Pantalla y trigger con bloqueo de fila | Rechazado por SQL real |
| La venta es todo o nada, con precio del servidor | `register_fiado_sale` | SQL real |
| No se editan ni borran movimientos | Políticas RLS (sin UPDATE ni DELETE) | 0 filas afectadas en SQL real |
| No se archiva a quien debe | Trigger de archivado | SQL real |
| Unidades enteras salvo lb, kg y litro | Pantalla y trigger | SQL real |

## 8. Autenticación, RLS, RPC y secretos

- **Aislamiento.** Unas 60 operaciones como anónimo, comercio A y comercio B en Postgres local con el SQL real. Ningún cruce: insertar con `owner_id` ajeno, usar clientes o productos de otro, leer, editar o borrar filas ajenas. Las claves foráneas compuestas `(id, owner_id)` son una segunda barrera eficaz.
- **RPC.** Ambas son `SECURITY INVOKER` con `search_path` vacío; la única función con privilegios elevados es `handle_new_user`, de trigger.
- **Secretos.** Ninguno en el árbol ni en el historial. `service_role` solo se usa en la función de Vercel. No se leyó ningún `.env` real: solo existe `.env.example`.
- **Redirecciones.** `safeReturnTo` resistió 25 intentos de redirección externa.
- **Migraciones.** Aplicar 001 y 003, con o sin 002, o solo 003, deja el mismo esquema que `schema.sql`, salvo `app_releases` y su bucket, que no tienen migración.
- **Pendiente de contrastar.** El estado del proyecto remoto: qué migraciones tiene, sus permisos y su configuración de Auth.

## 9. Offline, idempotencia y conflictos

**Estados de una operación**

```mermaid
stateDiagram-v2
  [*] --> pending: se guarda en IndexedDB
  pending --> syncing: hay turno y conexión
  syncing --> applied: applied o duplicate
  syncing --> pending: fallo de red
  syncing --> conflict: cambió en otro equipo
  syncing --> rejected: regla de negocio
  conflict --> pending: usar mi versión
  conflict --> discarded: conservar servidor
  rejected --> pending: reintentar
  rejected --> discarded: descartar
```

**Lo que resiste** (código real, servidor simulado): cerrar la app a mitad de envío, perder la respuesta, dos motores a la vez y un fallo a mitad de la descarga. Nada se duplica ni se pierde.

**Lo que falla en la línea base:** OFF-01 a OFF-04 y SES-03. El orden entre operaciones es por secuencia; un conflicto o rechazo bloquea solo su grupo (`clients:<id>`, `products:<id>`, `profiles:<id>`).

**Web.** Con `IS_NATIVE=false`, la cola, IndexedDB y los temporizadores no se activan.

## 10. UX, responsive, accesibilidad, idiomas y temas

Se midieron 90 vistas: 15 rutas en teléfono (360 px), tableta (820 px) y escritorio (1 440 px), en claro y oscuro, con datos sintéticos.

| axe-core (WCAG 2.x A/AA y buenas prácticas) | Nodos | Vistas afectadas |
|---|---|---|
| `color-contrast` | 441 | 74 |
| `label-content-name-mismatch` | 138 | 84 |
| `region` | 12 | 6 |
| `landmark-one-main` | 6 | 6 |
| `heading-order` | 6 | 6 |
| `scrollable-region-focusable` | 2 | 2 |

- **Desborde a 360 px:** Dashboard +253 px y Clientes +202 px.
- **Estados.** Carga, vacío, error y reintento existen en todas las pantallas privadas. Faltaba distinguir «sin conexión» de «vacío».
- **Doble clic.** Un doble clic real envía una sola escritura en Créditos.
- **Tutorial.** Los 40 pasos apuntan a elementos existentes y están traducidos; tiene trampa de foco y teclado.
- **Idiomas.** `lang` se actualiza. Las claves y plantillas que faltaban están en UX-06.

## 11. Pruebas, lint, tipos, compilación y CI

Esta sección y la siguiente describen el commit auditado; los resultados finales están en la 16. Medido en Windows con Node 24.21 y npm 11.19 (la CI usa Node 22).

| Comprobación | Resultado |
|---|---|
| `npm ci` | Correcto, 668 paquetes |
| `npm test` | 82 de 82 |
| `npm run lint` | 0 errores, 11 avisos |
| `npm run typecheck` | 0 errores |
| `npm run build` | Correcto, 2 594 módulos, un aviso de importación dinámica ineficaz |
| Cobertura de líneas | 14,8 % (16 de 102 archivos cargados) |
| CI (`deploy.yml`) | Las dos últimas ejecuciones, en verde; antes, varias en rojo el 7-dic |
| Web publicada | Coincide con el commit auditado |

**Las pruebas daban más confianza de la debida.** Al borrar las nueve activaciones de RLS de una copia, la suite seguía en verde (QA-01).

## 12. Dependencias, rendimiento y deuda técnica

- **Dependencias.** 50 de 89 declaraciones sin uso. Retirarlas deja `dist` idéntico byte a byte.
- **Avisos de seguridad.** 13: 2 críticos y 5 altos. Los críticos son de herramientas de desarrollo. `react-router` 6 no tiene arreglo sin pasar a la versión 7.
- **Licencias.** Casi todo MIT, ISC, Apache o BSD; sin GPL. El proyecto no declara licencia propia y el repositorio es público.
- **Peso.** Un único archivo inicial de 1 295 604 B (≈360 kB comprimido). `recharts` y sus dependencias suman unos 314 kB y solo los usa Informes.
- **Cálculo.** Informes crea un formateador de fecha por movimiento: 1,1 s con 1 000 movimientos y 10 s con 10 000.
- **Duplicación.** El reparto de pagos está escrito tres veces; `StatusBadge` y `Note`, tres; `Field`, dos.

## 13. Hallazgos

94 hallazgos tras unir duplicados entre agentes: **P0 0 · P1 16 · P2 52 · P3 26**. Esfuerzo: S (bajo), M (medio), L (alto). «Origen» indica qué agentes lo encontraron.

### P1: importantes

#### INT-01 · Integridad · web

- **Prioridad:** P1 · **Certeza:** Confirmado en Chromium y con SQL real · **Esfuerzo:** M · **Origen:** A, B, D, coord.
- **Evidencia:** `src/api/creditApi.js:86-107`, `clientsApi.js:55-61`, `productsApi.js:33-39`
- **Problema:** En la web, fiado, pago, cliente y producto se insertan sin id propio: el `newId()` se genera pero no viaja en el INSERT. Si se pierde la respuesta, repetir crea otra fila. Además Chromium reenvió por su cuenta el POST cuando la conexión se cortó antes de la respuesta: **un solo clic produjo dos fiados** (observado en HTTP/1.1 local; no se afirma que ocurra igual con Supabase).
- **Impacto:** Deuda o cobro duplicado que el comerciante no puede borrar (el libro es inmutable).
- **Recomendación:** Id estable por formulario, enviado en el INSERT; ante error, consultar por ese id antes de dar fallo.
- **Regresión:** Respuesta perdida y segundo clic = 1 fila
- **Estado:** Resuelto: cada formulario tiene su clave (`requestKey.js`), viaja como `id` del INSERT y `insertOnce` la consulta antes de dar error. Probado con respuestas perdidas en `web-data` y en navegador.

#### INT-02 · Integridad · créditos

- **Prioridad:** P1 · **Certeza:** Confirmado (código y navegador) · **Esfuerzo:** S · **Origen:** B, E, coord.
- **Evidencia:** `src/pages/Credit.jsx:80,109-123,135-146`
- **Problema:** Al cambiar de cliente se conservan importe y «Pago completo». Con «Pago completo» elegido para A, al pasar a B el botón salda la deuda de B sin confirmación.
- **Impacto:** Pago registrado al cliente equivocado, no editable.
- **Recomendación:** Reiniciar formularios al cambiar de cliente y tras registrar; confirmar el pago completo.
- **Regresión:** A completo → B = parcial y vacío
- **Estado:** Resuelto: los formularios se reinician por cliente y tras registrar; «Pago completo» se confirma con nombre e importe.

#### INT-14 · Integridad · créditos

- **Prioridad:** P1 · **Certeza:** Confirmado en Chrome (A); en ventas, por lectura · **Esfuerzo:** S · **Origen:** A, B, E
- **Evidencia:** `Credit.jsx:80,132`, `Products.jsx:198,245`
- **Problema:** Si nadie toca el selector, el cliente es `clients[0]` recalculado en cada refresco. Con «Berta» visible y el importe escrito, entra «Alma» por una reconexión y **el fiado se guarda en Alma**.
- **Impacto:** Deuda anotada al cliente equivocado, no editable.
- **Recomendación:** Exigir selección explícita y fijar el id; si el cliente desaparece, avisar sin saltar a otro.
- **Regresión:** Refresco con cliente anterior en orden = selección intacta
- **Estado:** Resuelto: el cliente se fija al mostrarse (`useSelectedClient`) y no cambia con un refresco; si desaparece, se pide elegir. Se conserva el primero de la lista como valor inicial.

#### SES-04 · Sesión

- **Prioridad:** P1 · **Certeza:** Confirmado en Chrome · **Esfuerzo:** S · **Origen:** A, E
- **Evidencia:** `AuthContext.jsx:30-47,128`, `ProtectedRoute.jsx:16-24`
- **Problema:** Con una sesión revocada (403), `SIGNED_OUT` descarta el intento en curso sin marcar la comprobación como terminada y `ProtectedRoute` la relanza sin fin: ~600 cierres de sesión en 3 s. Basta cerrar sesión en el móvil y abrir la web en /dashboard.
- **Impacto:** Spinner infinito y CPU al máximo hasta recargar.
- **Recomendación:** Marcar la comprobación al recibir `SIGNED_OUT` y no relanzarla desde la guarda.
- **Regresión:** 403 en /dashboard = /login en <2 s
- **Estado:** Resuelto: la guarda ya no relanza la comprobación; un cierre de sesión deja un único estado final.

#### SES-01 · Sesión

- **Prioridad:** P1 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** M · **Origen:** A, C, D, E, coord.
- **Evidencia:** `src/api/authClient.js:33-42`, `AuthContext.jsx:30-37,125-142`, `ProtectedRoute.jsx:16-24`
- **Problema:** `me()` trata cualquier error (red caída, 500, 503, 429) como sesión inválida y ejecuta `signOut()` global. En la web, un corte al recargar borra la sesión y la pantalla queda en blanco/spinner.
- **Impacto:** Expulsión por un fallo pasajero, en todos los dispositivos si el error es HTTP.
- **Recomendación:** Cerrar sesión solo ante 401/403 o sesión ausente; en lo demás conservarla y ofrecer reintento.
- **Regresión:** `me()` con 503 y sin red conserva sesión
- **Estado:** Resuelto: solo un 401/403 o la falta de sesión la cierran; en lo demás hay «Reintentar».

#### SES-02 · Sesión

- **Prioridad:** P1 · **Certeza:** Confirmado (librería real, red simulada) · **Esfuerzo:** S · **Origen:** A, C, D
- **Evidencia:** `src/api/authClient.js:246-266`
- **Problema:** Cerrar sesión sin red y con el token caducado devuelve error sin borrar la sesión guardada, y el código lo ignora. Al volver la red la sesión revive sin contraseña.
- **Impacto:** En un equipo compartido, otra persona entra a la cuenta.
- **Recomendación:** Borrar siempre la sesión local y comprobar el resultado.
- **Regresión:** Logout offline con token caducado = sin sesión guardada
- **Estado:** Resuelto: la sesión local se borra siempre, aunque el servidor no responda.

#### SES-03 · Sesión · offline

- **Prioridad:** P1 · **Certeza:** Confirmado (código real + RLS en Postgres local) · **Esfuerzo:** M · **Origen:** D, coord.
- **Evidencia:** `src/offline/index.js:149-178,222-240`, `src/api/supabaseClient.js`
- **Problema:** Si la renovación del token falla, supabase-js consulta con la clave anónima. RLS responde `[]` sin error: la app muestra «sin clientes» y en Android `pullAll` sustituye la copia local por una vacía.
- **Impacto:** Parece que se perdió el negocio; offline sigue vacío hasta una descarga buena. El servidor no pierde nada.
- **Recomendación:** Impedir consultas privadas con la clave anónima cuando hay sesión guardada; no reemplazar la copia sin sesión válida.
- **Regresión:** Renovación fallida = error visible y copia intacta
- **Estado:** Resuelto: una petición privada con la clave anónima se corta antes de salir y la copia local no se sustituye sin sesión válida.

#### OFF-01 · Offline

- **Prioridad:** P1 · **Certeza:** Confirmado (código real, servidor simulado) · **Esfuerzo:** M · **Origen:** D
- **Evidencia:** `src/offline/index.js:222-231`, `engine.js:118`
- **Problema:** Con conexión se muestra el dato remoto sin lo que sigue en cola. Si un cliente tiene un rechazo o conflicto, un pago nuevo queda en espera y el saldo no lo refleja.
- **Impacto:** Saldo falso y cobros repetidos.
- **Recomendación:** Aplicar la superposición también con conexión cuando haya operaciones abiertas.
- **Regresión:** Rechazo + pago = saldo con el pago
- **Estado:** Resuelto: lo que sigue en cola se ve también con conexión.

#### OFF-02 · Offline

- **Prioridad:** P1 · **Certeza:** Confirmado (SQL real en Postgres local) · **Esfuerzo:** M · **Origen:** D, coord.
- **Evidencia:** `src/offline/index.js:247-251`, `engine.js:147-153`, `supabase/schema.sql:704-709,739-744`
- **Problema:** Dos ediciones offline del mismo registro llevan la misma versión base: la primera cambia `updated_at` y la segunda choca con ella («cambiado en otro dispositivo»).
- **Impacto:** El uso normal sin conexión acaba en revisión manual y bloquea fiados y pagos de ese cliente.
- **Recomendación:** Propagar la `version` devuelta a las operaciones siguientes del mismo registro.
- **Regresión:** Dos ediciones offline = ambas aplicadas
- **Estado:** Resuelto: la versión devuelta pasa a las ediciones siguientes del mismo registro.

#### OFF-03 · Offline

- **Prioridad:** P1 · **Certeza:** Confirmado (código real, servidor simulado) · **Esfuerzo:** M · **Origen:** D
- **Evidencia:** `src/offline/index.js:65-89`, `engine.js:231-235`
- **Problema:** Un 502/503 se clasifica como rechazo de una regla. Con conexión se borra la operación aunque el servidor la hubiera aplicado; en cola queda rechazada y bloquea su grupo.
- **Impacto:** Duplicados al repetir y operaciones válidas detenidas.
- **Recomendación:** Rechazo solo si lo dice la RPC o una regla; 5xx, 429 y errores sin código vuelven a la cola.
- **Regresión:** 502 tras aplicar = 1 fila
- **Estado:** Resuelto: 5xx y 429 vuelven a la cola; solo una regla rechaza.

#### OFF-04 · Offline · red

- **Prioridad:** P1 · **Certeza:** Confirmado (cuelgue simulado) · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `src/api/supabaseClient.js:8-11`
- **Problema:** Ninguna petición tiene límite de tiempo. Con señal que no responde, guardar y leer quedan colgados aunque haya copia local.
- **Impacto:** «Guardando…» sin fin y repeticiones.
- **Recomendación:** Límite de tiempo en el `fetch` del cliente, tratado como error de red.
- **Regresión:** fetch que no responde = error de red
- **Estado:** Resuelto: todas las peticiones tienen límite de tiempo (`supabaseFetch.js`).

#### UX-01 · Resiliencia · web

- **Prioridad:** P1 · **Certeza:** Confirmado (simulado por E, reproducido por la coordinación) · **Esfuerzo:** S · **Origen:** A, E, coord.
- **Evidencia:** `src/App.jsx:104-123`, `Reports.jsx:177-187`, `Profile.jsx:182-194`
- **Problema:** Sin conexión, TanStack pausa la consulta (`isLoading=false`, sin datos) e Informes y Perfil lanzan un TypeError. No hay captura global: la pantalla queda en blanco.
- **Impacto:** La app deja de funcionar hasta recargar.
- **Recomendación:** ErrorBoundary global y estado «sin conexión» explícito.
- **Regresión:** Consulta pausada no rompe
- **Estado:** Resuelto: `ErrorBoundary` global y estado «sin conexión» en todas las pantallas.

#### UX-02 · Resiliencia · web

- **Prioridad:** P1 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** M · **Origen:** A, E, coord.
- **Evidencia:** `Clients.jsx:220,321-330`, `Credit.jsx:63,172-181`, `Products.jsx:187`, `Dashboard.jsx:28-50`, `NotificationBell.jsx:16`
- **Problema:** Sin conexión, la web afirma «no tienes clientes», B/. 0.00 o «estás al día».
- **Impacto:** Decisiones sobre datos falsos; posible alta duplicada de clientes.
- **Recomendación:** Tratar la consulta pausada como «sin conexión» y avisar.
- **Regresión:** Consulta pausada no muestra vacío
- **Estado:** Resuelto: sin datos se dice que no se pudieron leer, nunca «no tienes clientes».

#### DB-01 · Supabase · esquema

- **Prioridad:** P1 · **Certeza:** Confirmado (aviso leído; simulado en Postgres local) · **Esfuerzo:** S · **Origen:** C, coord.
- **Evidencia:** `supabase/schema.sql` (sin GRANT de tabla)
- **Problema:** Desde el 30-05-2026 los proyectos Supabase nuevos no exponen tablas sin GRANT explícito ([aviso oficial](https://github.com/orgs/supabase/discussions/45329)). El esquema no los incluye.
- **Impacto:** Un proyecto nuevo (pruebas o recuperación) responde 42501 en todas las tablas. Las bases existentes no cambian.
- **Recomendación:** Añadir GRANT mínimos en `schema.sql` y en una migración nueva.
- **Regresión:** Esquema sin privilegios por defecto + flujo básico
- **Estado:** Resuelto en `schema.sql` (proyectos nuevos) y en la 004 (existentes). Probado sin los permisos por defecto de Supabase.

#### A11Y-01 · Accesibilidad

- **Prioridad:** P1 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Clients.jsx:168-178,298`, `Contact.jsx:127-153`, `Credit.jsx:202,329-355`, `Products.jsx:99,309-432`, `Profile.jsx:348`, `Reports.jsx:150-158`, `Setup.jsx:178`
- **Problema:** `outline-none` sin sustituto: casi ningún campo muestra el foco (WCAG 2.4.7).
- **Impacto:** Quien usa teclado no sabe dónde escribe.
- **Recomendación:** Contorno global `:focus-visible` para campos.
- **Regresión:** Recorrido con Tab
- **Estado:** Resuelto: foco visible global con dos tonos, válido sobre crema y rojo.

#### A11Y-02 · Accesibilidad

- **Prioridad:** P1 · **Certeza:** Confirmado (cálculo) · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Login.jsx:92`, `Register.jsx:107,182`, `ResetPassword.jsx:75`, `ForgotPassword.jsx:51`
- **Problema:** Los errores de acceso tienen contraste 1.92:1 en oscuro y 3.30:1 en claro.
- **Impacto:** El motivo del fallo casi no se lee.
- **Recomendación:** Usar los pares `--bad-bg`/`--bad-text` (≥6.8:1).
- **Regresión:** Prueba de contraste de tokens
- **Estado:** Resuelto con los pares `--bad-bg`/`--bad-text`.

### P2: relevantes

#### INT-03 · Importes

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** B
- **Evidencia:** `src/lib/credit.js:115-122`, `products.js:25-29`
- **Problema:** «1,450» se lee como 1.45 y «10,000» como 10, aunque la app muestra `B/. 1,450.00`.
- **Impacto:** Importe mil veces menor registrado en el libro.
- **Recomendación:** Rechazar la coma seguida de tres dígitos como ambigua y explicar cómo escribirlo.
- **Regresión:** Tabla de formatos
- **Estado:** Resuelto: un importe ambiguo se rechaza y se explica cómo escribirlo. Admitirlo como millar es decisión pendiente (sección 14).

#### INT-04 · Inventario

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** A, B, D
- **Evidencia:** `Products.jsx:62-95`, `productsApi.js:41-46`
- **Problema:** Editar un producto envía todos los campos, incluido el stock que había al abrir la ventana.
- **Impacto:** Una venta hecha entre tanto se deshace en el stock.
- **Recomendación:** Enviar solo los campos cambiados.
- **Regresión:** Editar precio no toca stock
- **Estado:** Resuelto: solo viajan los campos cambiados. Si dos equipos editan el stock a la vez, gana el último (sección 14).

#### INT-05 · Inventario · offline

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** M · **Origen:** D
- **Evidencia:** `overlay.js:72`, `schema.sql:490`
- **Problema:** La venta sin conexión muestra el precio local y el servidor cobra el suyo.
- **Impacto:** La deuda final puede diferir de lo acordado, sin aviso.
- **Recomendación:** Decidir qué precio vale; enviar el precio visto y avisar si difiere.
- **Regresión:** Precio cambiado = aviso
- **Estado:** Pendiente: hay que decidir qué precio manda.

#### INT-12 · Ventas

- **Prioridad:** P2 · **Certeza:** Confirmado en Chrome · **Esfuerzo:** S · **Origen:** A
- **Evidencia:** `Products.jsx:192-196,452-460`
- **Problema:** La venta se desmonta al cambiar de pestaña o fallar un refresco: se pierden el carrito y su clave de idempotencia.
- **Impacto:** Carrito perdido; tras un 504, reintentar usa otra clave y puede duplicar venta y stock.
- **Recomendación:** Subir carrito y clave a la página.
- **Regresión:** 504 → cambiar pestaña → reintentar = mismo id
- **Estado:** Resuelto: carrito y clave viven en la página.

#### INT-13 · Escrituras sin red · web

- **Prioridad:** P2 · **Certeza:** Confirmado en Chrome · **Esfuerzo:** S · **Origen:** A, D
- **Evidencia:** `query-client.js:6-16`, `Credit.jsx:96-115`
- **Problema:** Sin conexión la escritura queda en pausa con «Guardando…». Si se sale y se repite, al reconectar se envían las dos; si se cierra la pestaña, se pierde.
- **Impacto:** Duplicados u operaciones perdidas.
- **Recomendación:** En web, fallar al momento con «sin conexión».
- **Regresión:** Offline = error visible y 0 envíos al reconectar
- **Estado:** Resuelto: sin conexión la web falla al momento y conserva lo escrito.

#### PER-01 · Rendimiento

- **Prioridad:** P2 · **Certeza:** Confirmado (medido) · **Esfuerzo:** S · **Origen:** B
- **Evidencia:** `src/lib/credit.js:15,20,219-233`, `reports.js:119,169`
- **Problema:** Se crea un `Intl.DateTimeFormat` por movimiento. Informes: 1.1 s con 1 000 movimientos, 10 s con 10 000.
- **Impacto:** Informes bloquea el teléfono en negocios con historial.
- **Recomendación:** Formateadores reutilizados.
- **Regresión:** Mismo resultado y tiempo acotado
- **Estado:** Resuelto: 21 ms con 1 000 movimientos y 145 ms con 10 000 (antes 1,1 s y 10 s).

#### OFF-05 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `engine.js:223`
- **Problema:** Si se pierde la señal pero el motor aún se cree en línea, se anula la versión base.
- **Impacto:** Sobrescribe en silencio lo cambiado en otro equipo.
- **Recomendación:** Conservar la base si el envío no ocurre al momento.
- **Regresión:** Primer envío falla + cambio ajeno = conflicto
- **Estado:** Resuelto.

#### OFF-06 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado (respuesta simulada) · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `src/offline/index.js:51,73`
- **Problema:** `/schema cache/` también casa con un fallo temporal de PostgREST y activa el modo de compatibilidad hasta reiniciar.
- **Impacto:** Escrituras sin conflicto ni auditoría.
- **Recomendación:** Limitarlo a función inexistente.
- **Regresión:** PGRST002 = sigue en RPC
- **Estado:** Resuelto.

#### OFF-07 · Offline · cuentas

- **Prioridad:** P2 · **Certeza:** Confirmado (simulado) · **Esfuerzo:** M · **Origen:** D
- **Evidencia:** `src/offline/index.js:65-67,300-306`
- **Problema:** Un envío en curso no se cancela al cambiar de cuenta ni compara dueño y sesión.
- **Impacto:** Con una ventana estrecha, datos de A creados en B.
- **Recomendación:** Comparar `user_id` con la sesión antes de enviar y parar el motor.
- **Regresión:** A en vuelo + sesión B = no se envía
- **Estado:** Resuelto.

#### OFF-08 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** M · **Origen:** D, coord.
- **Evidencia:** `src/offline/index.js:155,175,193`, `overlay.js:53,77`
- **Problema:** La copia local se fecha al terminar la descarga: un cambio aplicado durante ella no aparece, o se cuenta dos veces.
- **Impacto:** Saldo o stock falso hasta la siguiente descarga.
- **Recomendación:** Fechar al inicio y deduplicar por id.
- **Regresión:** Ambos cruces
- **Estado:** Resuelto.

#### OFF-09 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `engine.js:224-225,164`
- **Problema:** Si falla IndexedDB, el usuario ve error pero la operación sigue en memoria y se envía.
- **Impacto:** Pago duplicado al repetir.
- **Recomendación:** Guardar antes de encolar en memoria.
- **Regresión:** put falla = no se envía
- **Estado:** Resuelto.

#### OFF-10 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado (simulado) · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `src/offline/index.js:393-416`
- **Problema:** Cerrar sesión entre crear el motor y cargar la cola la da por vacía y borra lo pendiente.
- **Impacto:** Pérdida de operaciones (ventana de ms).
- **Recomendación:** Decidir leyendo siempre el disco.
- **Regresión:** Logout durante load
- **Estado:** Resuelto.

#### OFF-11 · Offline

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** D, coord.
- **Evidencia:** `creditApi.js:109-115`, `offline/index.js:84-85,127`
- **Problema:** En modo de compatibilidad, guardar ajustes usa id nulo; editar algo inexistente se da por aplicado. Los ajustes usan dos grupos distintos para la misma fila.
- **Impacto:** Ajustes rotos si falta la migración 003.
- **Recomendación:** Usar el id del usuario y exigir una fila afectada.
- **Regresión:** Ambos casos en compatibilidad
- **Estado:** Resuelto.

#### OFF-12 · Ajustes

- **Prioridad:** P2 · **Certeza:** Confirmado en Chrome · **Esfuerzo:** S · **Origen:** A, D
- **Evidencia:** `src/api/creditApi.js:26-36`
- **Problema:** Si falla `getUser`, los ajustes devuelven 100 / 15 días / bloqueo como si fueran reales.
- **Impacto:** Al cambiar solo los días se guardaron también límite 100 y bloqueo activo sobre 50/7/no.
- **Recomendación:** Propagar el error.
- **Regresión:** getUser falla = lanza
- **Estado:** Resuelto: si no se pueden leer, se avisa.

#### OFF-13 · Offline · rendimiento

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `offline/index.js:342-346`, `engine.js:170`
- **Problema:** Cada guardado con conexión en Android espera la descarga completa de todas las tablas.
- **Impacto:** Guardar tarda más cuanto más historial.
- **Recomendación:** No esperar la descarga; a medio plazo, incremental.
- **Regresión:** submit no espera la descarga
- **Estado:** Resuelto: guardar ya no espera la descarga. La descarga incremental queda en el roadmap.

#### OFF-14 · Offline · UI Android

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** D, E
- **Evidencia:** `describeOp.js:11-14`, `SyncStatus.jsx:113,126-131`
- **Problema:** El panel no dice de quién es un fiado o pago ni el importe de la venta, y «Descartar» no pide confirmación.
- **Impacto:** Se decide a ciegas sobre dinero.
- **Recomendación:** Mostrar cliente e importe; confirmar el descarte.
- **Regresión:** describeOp con nombre
- **Estado:** Resuelto: cliente e importe visibles y confirmación antes de descartar.

#### OFF-15 · Offline · arranque

- **Prioridad:** P2 · **Certeza:** Confirmado en Node; por verificar en teléfono · **Esfuerzo:** S · **Origen:** D
- **Evidencia:** `AuthContext.jsx:82`
- **Problema:** Abrir sin red con el token caducado espera ~25 s de reintentos antes de usar la sesión guardada.
- **Impacto:** Arranque muy lento justo sin señal.
- **Recomendación:** Sin red, leer primero la sesión guardada.
- **Regresión:** Arranque offline <2 s
- **Estado:** Resuelto: la sesión guardada se lee sin red.

#### SEC-01 · Autenticación

- **Prioridad:** P2 · **Certeza:** Confirmado en web · **Esfuerzo:** M · **Origen:** C
- **Evidencia:** `supabaseClient.js:8-11`, `oauthReturn.js:21-29`, `native.js:38-42`
- **Problema:** El flujo implícito acepta tokens que llegan en un enlace: un enlace preparado deja a la víctima dentro de la cuenta del atacante.
- **Impacto:** El comerciante registraría datos en una cuenta ajena.
- **Recomendación:** PKCE. Obliga a rehacer la recuperación de contraseña pedida desde Android y a probar los proveedores reales.
- **Regresión:** Enlace con tokens = ignorado
- **Estado:** Resuelto en el retorno de Android (24 dic 2026): solo se acepta un código PKCE (`src/native/oauthPkce.js`). La web y la recuperación siguen igual. Falta probar Facebook en un teléfono real.

#### SEC-02 · Cadena de suministro

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** C, coord.
- **Evidencia:** `PanamaStoresMap.jsx:13-14,83-87`
- **Problema:** La portada ejecuta MapLibre desde unpkg sin SRI, en el mismo origen donde viven los tokens.
- **Impacto:** Un CDN comprometido podría leer la sesión. Probabilidad baja.
- **Recomendación:** Empaquetarlo como dependencia cargada bajo demanda.
- **Regresión:** Ningún script externo
- **Estado:** Resuelto: MapLibre va empaquetado y se carga al acercarse al mapa.

#### SEC-03 · API de versiones

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** C
- **Evidencia:** `api/release.js:26-32`
- **Problema:** No comprueba que `version_code` corresponda a `version_name`.
- **Impacto:** Un error de tecleo con `mandatory` bloquea todos los Android.
- **Recomendación:** Exigir MAJOR·10000+MINOR·100+PATCH.
- **Regresión:** Código incoherente = 400
- **Estado:** Resuelto, con pruebas.

#### DB-02 · Supabase · RPC

- **Prioridad:** P2 · **Certeza:** Confirmado (SQL real) · **Esfuerzo:** S · **Origen:** C, D
- **Evidencia:** `schema.sql:679-829`, `003:396-539`
- **Problema:** `apply_sync_op` responde «applied» a un tipo desconocido con prefijo válido, y convierte cualquier fallo técnico en rechazo definitivo.
- **Impacto:** Pérdida silenciosa si la app sale antes que su SQL.
- **Recomendación:** `else raise` y capturar solo errores de negocio.
- **Regresión:** Tipo desconocido = rechazado
- **Estado:** Preparado en la 004, sin aplicar en remoto.

#### DB-03 · Supabase · auditoría

- **Prioridad:** P2 · **Certeza:** Confirmado (SQL real) · **Esfuerzo:** M · **Origen:** C
- **Evidencia:** `schema.sql:600-627`
- **Problema:** `audit_log` admite inserciones directas inventadas y las escrituras web no se auditan.
- **Impacto:** No sirve como evidencia.
- **Recomendación:** Decidir el alcance; auditar con triggers.
- **Regresión:** INSERT directo = 42501
- **Estado:** Pendiente: hay que decidir el alcance del historial.

#### DB-04 · Supabase · libro

- **Prioridad:** P2 · **Certeza:** Confirmado (SQL real) · **Esfuerzo:** S · **Origen:** B, C
- **Evidencia:** `schema.sql:131,230,440,649`
- **Problema:** Se aceptan fechas futuras o de 1990 y añadir productos a una venta antigua.
- **Impacto:** Movimientos no corregibles que distorsionan informes.
- **Recomendación:** Acotar la fecha y cerrar el detalle a la RPC.
- **Regresión:** 2099 = rechazado
- **Estado:** Parcial: la 004 impide fechas futuras. Fechas muy antiguas y detalle añadido a ventas viejas, pendientes.

#### DB-05 · Supabase · archivado

- **Prioridad:** P2 · **Certeza:** Confirmado (SQL real) · **Esfuerzo:** S · **Origen:** C
- **Evidencia:** `schema.sql:312-314`, `003:253-255`
- **Problema:** Tras la 003 no se puede cobrar a un cliente archivado con deuda heredada, y no hay «restaurar».
- **Impacto:** Deudas que la app no puede cobrar.
- **Recomendación:** Buscar esos casos antes de aplicar; añadir restauración.
- **Regresión:** Archivado con deuda
- **Estado:** Pendiente: requiere consultar datos reales y decidir si se puede restaurar.

#### DB-06 · Supabase · migraciones

- **Prioridad:** P2 · **Certeza:** Confirmado (7 rutas comparadas) · **Esfuerzo:** M · **Origen:** C
- **Evidencia:** `supabase/migrations/`
- **Problema:** Faltan la base, `app_releases` y el bucket; no hay registro de lo aplicado. La 003 contiene a la 001 y la 002.
- **Impacto:** El entorno no se puede reconstruir ni comprobar solo con migraciones.
- **Recomendación:** Línea base y prueba de paridad.
- **Regresión:** Migraciones = esquema
- **Estado:** Parcial: la 004 versiona `app_releases` y su bucket, y una prueba comprueba que las migraciones dejan la base igual que `schema.sql`. Falta saber qué hay aplicado en remoto.

#### UX-03 · Móvil

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** S · **Origen:** coord.
- **Evidencia:** `Dashboard.jsx:126-160`, `Clients.jsx:270-300`
- **Problema:** Desborde horizontal a 360 px: +253 px en Dashboard y +202 px en Clientes.
- **Impacto:** Contenido cortado en el teléfono, el uso principal.
- **Recomendación:** `min-w-0` en las columnas.
- **Regresión:** Ninguna ruta desborda a 360 px
- **Estado:** Resuelto: 0 px de desborde en las 90 vistas.

#### UX-04 · Móvil

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** S · **Origen:** E, coord.
- **Evidencia:** `Products.jsx:290-315,501-510`
- **Problema:** A 360 px «Quitar» queda cortado y el nombre del producto en la venta dispone de unos 50 px.
- **Impacto:** Vender desde el teléfono es difícil.
- **Recomendación:** Botones y controles en segunda línea.
- **Regresión:** Capturas a 320/360
- **Estado:** Resuelto.

#### UX-05 · Móvil

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** M · **Origen:** E, coord.
- **Evidencia:** `Clients.jsx:342-400`, `Reports.jsx:280-330`
- **Problema:** En la web móvil las tablas esconden importe y «Ver detalle» tras un desplazamiento lateral.
- **Impacto:** No se ve lo importante.
- **Recomendación:** Tarjetas bajo `sm`, como ya hace Android.
- **Regresión:** Importe visible a 360 px
- **Estado:** Resuelto: tarjetas en teléfono.

#### UX-06 · Idiomas

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** M · **Origen:** E, coord.
- **Evidencia:** `Products.jsx:394,405,448`, `translations.js:152`, `credit.js`, `reports.js:143,288`
- **Problema:** Textos en inglés en la versión española: pestañas, «Pendiente desde hace 1 day», «Estado: Overdue», «unit», mensajes de error y exportaciones.
- **Impacto:** Interfaz a medias para tenderos.
- **Recomendación:** Completar claves y prueba que recorra los usos de `t()`.
- **Regresión:** Ninguna clave sin traducir
- **Estado:** Resuelto, con una prueba que recorre todos los usos de `t()` y otra en navegador.

#### UX-08 · Errores invisibles

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Credit.jsx:116`, `Clients.jsx:250-253`
- **Problema:** El bloqueo automático y el recordatorio fallan sin avisar.
- **Impacto:** El usuario cree que se guardó.
- **Recomendación:** Mostrar el error.
- **Regresión:** Mutación fallida = aviso
- **Estado:** Resuelto.

#### UX-09 · Diálogos

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** M · **Origen:** E, coord.
- **Evidencia:** `Clients.jsx:77,127-206`, `Products.jsx:75,102-179`, hojas de `src/native`
- **Problema:** Sin trampa ni devolución de foco; se cierran con Esc o el fondo aunque estén guardando.
- **Impacto:** Datos perdidos y teclado fuera del diálogo.
- **Recomendación:** Hook común de diálogo.
- **Regresión:** Tab no sale; el foco vuelve
- **Estado:** Resuelto: `useDialog` común.

#### UX-10 · Configuración inicial

- **Prioridad:** P2 · **Certeza:** Confirmado por lectura · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Setup.jsx:26,152`
- **Problema:** Si falla la lectura de reglas se muestran valores por defecto y se pueden guardar encima.
- **Impacto:** Podría sobrescribir reglas reales.
- **Recomendación:** Bloquear el envío y reintentar.
- **Regresión:** Error = envío bloqueado
- **Estado:** Resuelto: sin reglas leídas no hay formulario que guardar.

#### UX-11 · Textos de acceso

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E, coord.
- **Evidencia:** `OAuthOptions.jsx:78-82`, `Login.jsx:51-53`, `Register.jsx:88-90`
- **Problema:** El tendero lee instrucciones de desarrollo sobre Supabase.
- **Impacto:** Confusión y mala imagen.
- **Recomendación:** Mensaje neutro.
- **Regresión:** Ningún texto visible contiene «Supabase»
- **Estado:** Resuelto.

#### UX-12 · Navegación

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `App.jsx:82`
- **Problema:** Al pedir acceso se pierde la página de destino, aunque Login admite `returnTo`.
- **Impacto:** Hay que volver a buscarla.
- **Recomendación:** Pasar `returnTo`.
- **Regresión:** /reports → login → /reports
- **Estado:** Resuelto.

#### UX-13 · 404

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** S · **Origen:** E, coord.
- **Evidencia:** `PageNotFound.jsx:25-81`
- **Problema:** Página ajena a la marca, sin tema oscuro ni `<main>`, con una nota heredada sobre «the AI».
- **Impacto:** Mala imagen; además consulta la sesión sin necesidad.
- **Recomendación:** Rehacer con los tokens de FIA'O.
- **Regresión:** 404 en claro y oscuro
- **Estado:** Resuelto.

#### UX-14 · Contacto

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Home.jsx:310`, `Privacy.jsx`, `Footer.jsx:60`
- **Problema:** Las solicitudes de privacidad y soporte llevan a Contacto, que exige cuenta.
- **Impacto:** Un visitante no puede ejercer sus derechos ni preguntar.
- **Recomendación:** Publicar un canal sin cuenta (decisión del dueño).
- **Regresión:** Visitante alcanza un canal
- **Estado:** Pendiente: falta un canal público, que solo puede definir el dueño.

#### UX-15 · Android

- **Prioridad:** P2 · **Certeza:** Probable (sin dispositivo) · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `index.css:216,232,272-278,312`
- **Problema:** La animación de la barra inferior conserva `transform` y gana a la regla que la oculta con el teclado; el aviso flotante queda descentrado.
- **Impacto:** Barra encima del teclado.
- **Recomendación:** `animation-fill-mode: backwards`.
- **Regresión:** Prueba en teléfono
- **Estado:** Resuelto: comprobado con la variante Android simulada en navegador, no en un teléfono.

#### A11Y-03 · Contraste

- **Prioridad:** P2 · **Certeza:** Confirmado con axe · **Esfuerzo:** S · **Origen:** E, coord.
- **Evidencia:** `index.css:95`, `Footer.jsx`, `AuthLayout.jsx:87`, `Credit.jsx:441`
- **Problema:** `--text-faint` claro 3.08–3.19:1; pie 4.15; otros textos blancos translúcidos 2.8–3.8. axe: 441 nodos en 74 de 90 páginas.
- **Impacto:** Texto secundario difícil de leer al sol.
- **Recomendación:** Ajustar tokens y opacidades.
- **Regresión:** axe sin fallos de contraste
- **Estado:** Resuelto: 0 nodos.

#### A11Y-04 · Semántica

- **Prioridad:** P2 · **Certeza:** Confirmado con axe y lectura · **Esfuerzo:** M · **Origen:** E, coord.
- **Evidencia:** Errores de `Login`, `Register`, `ResetPassword`, `Clients.jsx:324`, `Credit.jsx:175`, `Products.jsx:257`, `Reports.jsx:180`
- **Problema:** Errores sin `role=alert`, buscadores sin nombre, filtros y tipo de pago sin estado expuesto, nombres accesibles que no contienen el texto visible.
- **Impacto:** El lector de pantalla no anuncia fallos ni selección.
- **Recomendación:** Roles, `aria-pressed`, `radiogroup`, nombres.
- **Regresión:** axe sin incumplimientos
- **Estado:** Resuelto.

#### A11Y-05 · Navegación

- **Prioridad:** P2 · **Certeza:** Confirmado en Chromium · **Esfuerzo:** S · **Origen:** E, coord.
- **Evidencia:** `index.html:18`, `Navbar.jsx:71-159`
- **Problema:** Título único en todas las rutas; sin `aria-current` ni salto al contenido.
- **Impacto:** Orientación pobre con lector de pantalla e historial del navegador.
- **Recomendación:** Título por ruta, `aria-current`, enlace de salto.
- **Regresión:** `document.title` por ruta
- **Estado:** Resuelto: título por ruta, `aria-current` y «Saltar al contenido».

#### A11Y-06 · Interacción

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** M · **Origen:** E, coord.
- **Evidencia:** Interruptores de `Credit`, `Profile`, `Setup`; lista de objetivos táctiles
- **Problema:** Interruptor apagado con contraste 1.20:1 y botones de 24–36 px.
- **Impacto:** Difícil de ver y pulsar.
- **Recomendación:** Borde visible y área táctil de 44 px.
- **Regresión:** Medición de objetivos
- **Estado:** Resuelto.

#### A11Y-07 · Gráficos

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** E
- **Evidencia:** `Reports.jsx:230-243`
- **Problema:** Gráfico sin alternativa textual y series con 1.43:1.
- **Impacto:** Información inaccesible.
- **Recomendación:** Tabla oculta para lector y colores con contraste.
- **Regresión:** axe / lector
- **Estado:** Resuelto: tabla equivalente para lector y contorno con contraste en las barras.

#### ARQ-01 · Rendimiento

- **Prioridad:** P2 · **Certeza:** Confirmado (medido) · **Esfuerzo:** M · **Origen:** A, D, F, coord.
- **Evidencia:** `src/App.jsx:15-29`
- **Problema:** Sin división por rutas: 1 295 604 B en un solo archivo (~360 kB gzip).
- **Impacto:** Primera carga pesada en móvil.
- **Recomendación:** `React.lazy` por página.
- **Regresión:** Presupuesto de tamaño en CI
- **Estado:** Resuelto: carga inicial de ≈360 kB a ≈166 kB comprimidos.

#### QA-01 · Pruebas · SQL

- **Prioridad:** P2 · **Certeza:** Demostrado con mutaciones · **Esfuerzo:** M · **Origen:** F, coord.
- **Evidencia:** `tests/safety-contracts.test.mjs:32-97`
- **Problema:** Cinco pruebas de seguridad leen el código como texto. Borrar **las nueve activaciones de RLS**, el bloqueo de concurrencia o el trigger de archivado deja la suite en verde; renombrar una variable inocua la rompe.
- **Impacto:** Falsa sensación de protección. No es un fallo activo.
- **Recomendación:** Ejecutar el SQL real en un Postgres efímero con dos comercios.
- **Regresión:** Repetir las mutaciones y exigir fallo
- **Estado:** Resuelto: `database.test.mjs` ejecuta el SQL real con dos comercios. Quitar RLS, el bloqueo o el trigger hace fallar la suite (comprobado).

#### QA-02 · Pruebas

- **Prioridad:** P2 · **Certeza:** Medido · **Esfuerzo:** M · **Origen:** A, F
- **Evidencia:** `src/api/*`, `src/contexts/*`, `src/offline/index.js`
- **Problema:** Sin ninguna prueba: datos, sesión y transporte offline. Cobertura real 14,8 % de líneas; se cargan 16 de 102 archivos.
- **Impacto:** Los fallos P1 de este informe no los habría detectado nada.
- **Recomendación:** Pruebas con Supabase simulado y E2E.
- **Regresión:** Cobertura por carpeta
- **Estado:** Resuelto: datos, sesión y transporte offline con pruebas, y 14 pruebas en navegador. Código nativo de Android, solo simulado.

#### QA-03 · Lint

- **Prioridad:** P2 · **Certeza:** Demostrado · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** `eslint.config.js:18-19,40,67,78`
- **Problema:** `rules` pisa las reglas recomendadas que se intentaban activar: quedan 7 en páginas y 4 en el resto. Variables inexistentes pasan el lint.
- **Impacto:** Errores que el lint debería parar.
- **Recomendación:** Poner los conjuntos recomendados como entradas propias.
- **Regresión:** Archivo trampa con variable inexistente
- **Estado:** Resuelto.

#### CI-01 · CI

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** `.github/workflows/deploy.yml:8-11`
- **Problema:** `pages: write` e `id-token: write` en todos los trabajos, también donde `npm ci` ejecuta código de terceros.
- **Impacto:** Superficie innecesaria en la cadena de publicación.
- **Recomendación:** Lectura global y permisos solo en `deploy`.
- **Regresión:** Revisar permisos en el registro
- **Estado:** Resuelto en el archivo; no se ha ejecutado en GitHub.

#### CI-02 · CI

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** Ajustes de GitHub
- **Problema:** `main` no tiene protección. El 7-dic hubo seis ejecuciones seguidas en rojo por push directo; la CI evitó publicarlas.
- **Impacto:** Código roto en la rama principal.
- **Recomendación:** PR obligatorio con las comprobaciones en verde.
- **Regresión:** PR de prueba
- **Estado:** Pendiente: es configuración de GitHub.

#### CI-03 · Compilación

- **Prioridad:** P2 · **Certeza:** Compilación simulada · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** `vite.config.js:22`, `supabaseClient.js:9`
- **Problema:** En Vercel, sin variables de Supabase, la compilación termina bien y publica una web cuyo acceso no funciona.
- **Impacto:** Publicación rota sin aviso.
- **Recomendación:** Incluir `VERCEL` en la comprobación.
- **Regresión:** Compilar con `VERCEL=1` sin variables = falla
- **Estado:** Resuelto.

#### DEP-01 · Dependencias

- **Prioridad:** P2 · **Certeza:** Comprobado: `dist` idéntico byte a byte sin ellos · **Esfuerzo:** S · **Origen:** F, coord.
- **Evidencia:** `package.json`
- **Problema:** 50 paquetes declarados que nadie usa (194 instalados de más); entre ellos `react-leaflet`, con licencia Hippocratic-2.1, no abierta según OSI.
- **Impacto:** Más superficie de ataque, avisos y tiempo de instalación.
- **Recomendación:** Retirarlos.
- **Regresión:** Hash de `dist` y pruebas
- **Estado:** Resuelto: 668 → 493 paquetes instalados.

#### DEP-02 · Dependencias

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** `package-lock.json`
- **Problema:** `npm audit`: 13 avisos (2 críticos, 5 altos). Los críticos están en herramientas de desarrollo (Vite, cross-spawn).
- **Impacto:** Afecta al equipo de desarrollo y a la CI, no a los usuarios.
- **Recomendación:** Actualizar dentro del rango actual.
- **Regresión:** Suite completa
- **Estado:** Parcial: 13 → 3 avisos. Quedan `react-router` 6 y `tar`, sin arreglo compatible.

#### DOC-01 · Documentación

- **Prioridad:** P2 · **Certeza:** Confirmado · **Esfuerzo:** S · **Origen:** F
- **Evidencia:** `README.md:238`, `AGENTS.md:30`
- **Problema:** Dicen que Google en Android abre el navegador; el código usa Credential Manager y no se documenta su configuración.
- **Impacto:** Quien configure Android seguirá pasos equivocados.
- **Recomendación:** Documentar el flujo real.
- **Regresión:** –
- **Estado:** Resuelto.

### P3: menores

| ID | Área | Evidencia | Problema e impacto | Certeza | Recomendación | Regresión | Esf. | Origen | Estado |
|---|---|---|---|---|---|---|---|---|---|
| INT-06 | Redondeo | `products.js:68`, `overlay.js:72`, `schema.sql:490` | La línea puede diferir 1 céntimo entre pantalla y servidor (0.15×4.1). Diferencia de un céntimo. | Confirmado | Redondeo decimal común. | Casos frontera | S | B | Resuelto: `lineCents` redondea igual que Postgres. |
| INT-07 | Paginación | `creditApi.js:65-68` | Paginación descendente por desplazamiento: una inserción simultánea puede repetir u omitir filas. Saldo momentáneo incorrecto con >1000 filas. | Confirmado por lectura | Orden ascendente estable y deduplicar por id. | Inserción entre páginas | S | B | Resuelto: una fila repetida se cuenta una vez. |
| INT-08 | Exportación | `reportExport.js:53`, `reports.js:233,283-291` | El PDF corta importes de más de 14 caracteres y las descripciones salen en inglés. Importe ilegible desde B/. 100 000. | Confirmado | No truncar importes y traducir. | Importe grande íntegro | S | B, E | Resuelto. |
| INT-09 | Duplicación de reglas | `credit.js:35-75,175-195`, `reports.js:107-118`, `Clients.jsx:239-245` | El reparto de pagos está escrito tres veces y el orden de deudores dos. Riesgo de divergencia futura; hoy coinciden (1 500 historiales). | Confirmado | Un solo repartidor. | Equivalencia aleatoria | S | B | Resuelto: un solo `allocatePayments`. |
| INT-10 | Límites | `Credit.jsx`, `products.js`, `schema.sql:329` | Sin máximo en fiado o stock y mensajes SQL con `###` desde un millón. Error técnico poco claro. | Confirmado | Validar con `MAX_AMOUNT`. | Importe máximo | S | B | Resuelto. |
| INT-11 | Fecha | `Dashboard.jsx:34`, `Credit.jsx:88-93` | Cálculos memorizados que no dependen de «hoy». Pantalla abierta tras medianoche con estados de ayer. | Confirmado por lectura | Añadir la fecha a las dependencias. | Cambio de día | S | B | Resuelto. |
| DB-07 | Supabase · vista | `schema.sql:239-259` | `client_balances` no aplica FIFO; la app no la usa. Vencido distinto en consultas SQL manuales. | Confirmado (SQL real) | Corregirla o retirarla. | Vista = credit.js | S | B, coord. | Preparado en la 004, sin aplicar en remoto. |
| DB-08 | Supabase · endurecimiento | `schema.sql:53-73,138-174,217-219,546-552,840` | `apply_sync_op` ejecutable por anon, antispam eludible con `created_at`, `NaN` y textos sin límite, FK sin índice, borrado físico de clientes sin historial. Defensa en profundidad. | Confirmado (SQL real) | Migración de endurecimiento por fases. Antes de revocar a anon, la app debe tratar 42501 sin sesión como fallo de sesión. | Matriz A/B/anon | M | C, D | Parcial: la 004 cubre el antispam, los índices y el acceso anónimo. `NaN`, longitud de textos y borrado físico, pendientes. |
| OFF-16 | Offline | `offline/index.js:118,169-176,278-279`, `engine.js:100-106` | Copia reescrita tras cerrar sesión, historial podado antes de refrescar, sin descarga periódica con cola bloqueada, fecha futura no recortada en compatibilidad. Casos raros de datos desfasados. | Confirmado | Comprobaciones puntuales. | Una por caso | S | D | Parcial: resueltos la copia tras cerrar sesión y la descarga con cola bloqueada; la fecha futura la corrige la 004. El orden de poda del historial sigue igual. |
| SEC-04 | Autenticación | `ResetPassword.jsx:15`, `authClient.js:155`, `Register.jsx:32` | Cambiar contraseña con cualquier sesión abierta; el registro revela si un correo existe; sin mínimo en cliente. Enumeración y toma de sesión abierta. | Confirmado por lectura | Exigir recuperación; mensaje neutro. | — | S | A, C | Parcial: cambiar la contraseña exige el enlace de recuperación y hay mínimo de 8. El registro sigue diciendo si un correo ya existe. |
| SEC-05 | Repositorio Android | `android/.gitignore:55-58` | `.jks`, `.keystore`, `keystore.properties` y `google-services.json` no se ignoran. Hoy no hay ninguno. Subida accidental de claves de firma. | Confirmado | Ignorarlos. | `git check-ignore` | S | C, F | Resuelto para claves y almacenes. `google-services.json` no es secreto y no se ignora. |
| SEC-06 | Terceros | `PhoneMockup.jsx:8-35` | Imagen de vecteezy en la portada, nombres con erratas y «$32.50» entre balboas. Petición a un tercero no citado en Privacidad. | Confirmado | Icono local y datos corregidos. | Sin imágenes de terceros | S | C, E, coord. | Resuelto. |
| SEC-07 | Errores crudos | `check(error)` en `src/api/*`, `App.jsx:46-49` | El usuario ve mensajes de Postgres o de red en inglés. Poco accionable. | Confirmado | Traductor único de errores. | Códigos conocidos | M | C, E | Resuelto: `apiError.js`. |
| SEC-08 | API de versiones | `api/version.js:20` | `fetch` sin límite de tiempo. Función colgada si Supabase no responde. | Confirmado | `AbortSignal.timeout`. | — | S | C | Resuelto. |
| ARQ-02 | Rendimiento | `creditApi.js:59-83`, `clientsApi.js:25-37`, `Reports.jsx:60` | Créditos, Informes, Panel y Clientes descargan cada uno todo el historial. Tráfico y espera crecientes. | Confirmado por lectura | Una sola consulta del libro compartida; a medio plazo, agregados en el servidor. | Contar peticiones al navegar | M | A | Pendiente, sin prisa: el proyecto apunta a unas 10 tiendas y funciona bien con los volúmenes probados. |
| ARQ-03 | Mantenibilidad | `Credit`, `Clients`, `Products`, `Profile`, `Setup`, `Login`, `Register` | Componentes repetidos (`StatusBadge` ×3, `Note` ×3, `Field` ×2, `handleOAuth` ×2), tres escritores de `profiles`, código muerto y `Home.jsx:40` consulta Supabase fuera de `src/api`. Cada cambio hay que hacerlo varias veces. | Confirmado (grafo de imports) | Componentes comunes y `src/api/releasesApi.js`. | Lint y typecheck | M | A | Parcial: piezas comunes en `components/shared`, código muerto retirado y `releasesApi.js`. Siguen existiendo tres puntos que guardan el perfil, ya con el mismo formato. |
| SES-05 | Acceso con proveedores | `authClient.js:236-242` | Cancelar o fallar el acceso con un proveedor vuelve a /login sin mensaje. No se sabe qué falló. | Confirmado en Chrome | Leer `error_description` y mostrar un aviso. | `#error=` = aviso | S | A | Resuelto. |
| UX-17 | Perfil | `settings.js:73-113`, `ProfileGate.jsx:11` | Perfil deja guardar sin nombre de tienda y expulsa a /setup sin explicación. Confusión. | Confirmado en Chrome | Validar obligatorios en Perfil. | Guardar vacío = error | S | A | Resuelto. |
| UX-16 | Detalles | `ThemeContext.jsx:9-31`, `ScrollToTop.jsx:19`, `Footer.jsx:23-60`, `Register.jsx:65-145`, `PanamaStoresMap.jsx:45-49` | Destello claro al cargar en oscuro, `/#sección` directo no desplaza, enlaces de pie muertos con sesión, reenvío de código sin espera, filtros de mapa vacíos. Pulido. | Confirmado | Arreglos puntuales. | Una por caso | S | E, coord. | Resuelto: tema aplicado antes de pintar, enlaces directos a secciones, pie útil con sesión, espera al reenviar y mapa sin resultados explicado. |
| A11Y-08 | Detalles | `Clients.jsx:353`, `Reports.jsx:303`, `Setup.jsx:63`, `index.css:315` | Tablas sin `scope`, zonas con scroll sin foco, páginas sin `<main>`, saltos de encabezado, reducción de movimiento solo en Android, campos <16 px (zoom en iOS). Fricción con ayudas técnicas. | Confirmado | Arreglos puntuales. | axe | S | E, coord. | Resuelto. |
| QA-04 | Calidad | `eslint.config.js:9-17`, `jsconfig.json:19-20`, `tests/api.test.mjs:41-44` | 12 archivos sin reglas de lint, 5 sin comprobación de tipos y una prueba que falla si existe `VITE_SUPABASE_URL`. Huecos pequeños. | Medido | Incluirlos y limpiar el entorno en la prueba. | Ejecutar con la variable puesta | S | F, coord. | Resuelto. |
| CI-04 | CI | `deploy.yml:16,23-80` | Acciones fijadas por etiqueta y no por SHA, `cancel-in-progress` también en `main`, y no se compila el modo Android. Riesgo bajo de cadena de suministro y regresiones tardías. | Confirmado | Cancelar solo en PR, compilar Android en CI, fijar SHA. | CI | S | F | Parcial: cancelación solo en PR y compilación Android añadida. Las acciones siguen fijadas por etiqueta. |
| CI-05 | Hosting | `deploy.yml:67` | En Pages, `/privacy` y `/terms` cargan pero responden HTTP 404. Buscadores y verificadores (Google Play, OAuth) pueden rechazarlas. | Confirmado en vivo | Generar un HTML por ruta pública. | `curl -I` = 200 | S | F, coord. | Resuelto en el archivo; no se ha ejecutado en GitHub. |
| DEP-03 | Dependencias | `package.json` | `react-router` 6 tiene un aviso alto sin arreglo dentro de la versión 6; aquí la exposición es baja. `engines` admite Node 22.0 y Vite 8 pide 22.12. Deuda futura. | Confirmado | Planificar React Router 7; corregir `engines`. | Navegación y retorno de acceso | M | F | Parcial: `engines` corregido. React Router 7 queda planificado. |
| QA-05 | Android | `android/app/src/androidTest/.../ExampleInstrumentedTest.java:24` | La prueba de ejemplo espera `com.getcapacitor.app`. Fallaría si se ejecutara. | Por lectura | Corregir el identificador. | Gradle | S | F | Resuelto; esa prueba no se ha ejecutado en un dispositivo. |
| DOC-02 | Documentación | `README.md:77-132,282-289,405-419`, `INTEGRACION-TUTORIAL.md`, `docs/ESTADO…:42-44` | Hosting, variables, comandos previos al PR y número de archivos desactualizados; una frase suelta en la licencia. Confusión. | Confirmado | Corregir. | – | S | F, coord. | Resuelto. |

## 14. No comprobado y preguntas pendientes

**No comprobado, y por qué**

| Qué | Motivo | Cómo cerrarlo |
|---|---|---|
| Proyecto Supabase real: migraciones aplicadas, permisos, Auth, bucket | Prohibido conectarse en esta fase | Lectura autorizada en el panel |
| Teléfono o emulador Android: IndexedDB, notificaciones, instalación del APK, Google | No se compiló ni se instaló un APK. La interfaz Android se vio en un navegador con un puente simulado | Prueba manual en un dispositivo |
| Proveedores reales (Google, Apple, Facebook, Microsoft) y correos | No se usan cuentas reales | Prueba con cuentas de ensayo |
| `deploy.yml` modificado | Al cerrar el informe solo se habían ejecutado sus comandos en local. La CI del PR prueba la compilación; la publicación en Pages, no | Fusionar el PR |
| Lectores de pantalla y Safari/iOS | No disponibles aquí. axe y el teclado se probaron en Chromium | Prueba manual con VoiceOver y TalkBack |
| Rendimiento con datos y red reales | Solo hay datos sintéticos locales | Medir en producción |

**Decisiones que corresponden al dueño**

1. **Cómo pasan estas mejoras a `Fia-O`**, que es el repositorio oficial y parte del mismo código.
2. **Precio de una venta hecha sin conexión** (INT-05): ¿el que vio el comerciante o el que tenga el servidor al sincronizar?
3. **«1,450»** (INT-03): hoy se rechaza por ambiguo. ¿Se quiere aceptar como mil cuatrocientos cincuenta?
4. **Stock editado desde dos equipos:** gana el último. ¿Se quiere un ajuste por diferencia (+5, −2)?
5. **Un cambio rechazado bloquea los demás del mismo cliente.** Es prudente, pero puede frenar cobros.
6. **Cerrar sesión con cambios sin enviar:** se conservan en el teléfono. ¿Avisar o impedirlo?
7. **Canal público de contacto** (UX-14), **borrado de cuenta y conservación de datos** (Ley 81 de 2019; conviene revisión legal).
8. **Historial de auditoría** (DB-03): ¿solo la sincronización o también la web?
9. **Clientes archivados con deuda** (DB-05): ¿se pueden restaurar?
10. **Modo de compatibilidad** con bases sin `apply_sync_op`: ¿sigue haciendo falta?
11. **Licencia del proyecto:** el repositorio es público y no tiene ninguna.
12. **Barra inferior de Android:** el CSS pide una barra flotante con márgenes, pero otra regla anterior la deja a todo el ancho. ¿Cuál se quiere?

## 15. Roadmap

**Ahora (días)**

1. Revisar el PR, con la CI en verde, y probar la web publicada en `Fiao.test`.
2. Leer qué migraciones tiene el proyecto real y, con copia de seguridad, aplicar las que falten y la 004. El `Fia-O` actual es compatible; solo dejan de vender las versiones anteriores al 14-11-2026.
3. Probar en un teléfono: vender y cobrar sin señal, cerrar la app, volver a conectar.
4. Proteger `main`: PR obligatorio con las comprobaciones en verde (CI-02).

**Corto plazo (semanas)**

5. PKCE en web y Android, con prueba de cada proveedor (SEC-01).
6. Resolver las decisiones 2 a 9 y publicar un canal de contacto.
7. Segunda migración: fechas antiguas, `NaN`, longitud de textos y detalle de ventas (DB-04, DB-08).
8. Subir a React Router 7 (DEP-03).

**Medio plazo (meses)**

9. Un solo libro compartido y descarga incremental en Android (ARQ-02, OFF-13).
10. Nada más en el servidor por ahora: el proyecto apunta a unas 10 tiendas y lo medido sobra para eso.
11. Cifrar la copia local del teléfono.
12. Fijar las acciones de CI por SHA con un actualizador automático (CI-04).

## 16. Línea base y resultados posteriores

Medido en el mismo equipo. La línea base es el commit auditado; el resultado, el árbol de trabajo final tras una instalación limpia con `npm ci`.

| Comprobación | Antes | Después |
|---|---|---|
| `npm test` | 82 de 82 | **124 de 124** |
| Pruebas en navegador | No había | **14 de 14** |
| `npm run lint` | 0 errores, 11 avisos, sin las reglas recomendadas | **0 y 0**, con ellas y en todo el repositorio |
| `npm run typecheck` | 0 errores, 5 archivos fuera | **0 errores**, todos incluidos |
| `npm run build` | Correcto | Correcto |
| Compilación web en modo Android | No se comprobaba en CI | Correcta (sin empaquetar APK) |
| Líneas cubiertas por `npm test`, sobre todo el código | 14,8 % (16 de 102 archivos) | **24,6 %** (36 de 143 archivos) |
| Carga inicial de JavaScript | 1 295 604 B (≈360 kB comprimido) | **553 448 B** (≈166 kB) |
| Paquetes instalados | 668 | **493** |
| `npm audit` | 13 (2 críticos, 5 altos) | **3** (0 críticos, 2 altos) |
| axe: nodos con problemas, 90 vistas | 605 | **0** |
| Desborde a 360 px | Dashboard +253, Clientes +202 | **0** |
| Informes con 10 000 movimientos | 10 s | **0,15 s** |

- **Las pantallas siguen sin pruebas unitarias.** Se cubren con las pruebas de navegador, que no cuentan en ese porcentaje.
- **Las 90 vistas** se midieron antes de los últimos retoques. Después se repitió axe con la suite de navegador: todas las rutas en teléfono y escritorio, en claro y oscuro, más ventanas y menús abiertos.
- **Peso total.** `dist` pasa de 2,3 a 3,4 MB porque MapLibre (1 MB) ya no viene de un tercero. Solo se descarga al acercarse al mapa.

## 17. Herramientas y dependencias

**Skills usadas**

| Skill | Origen | Para qué |
|---|---|---|
| `supabase-postgres-best-practices` | Plugin de Supabase, ya instalado | Revisar RLS, permisos, índices y la 004 |
| `design:accessibility-review` | Plugin de diseño, ya instalado | Criterios de la auditoría de accesibilidad (agente E) |
| `built-in-browser` | Incluida en la aplicación | Ver la web publicada y la local |

No se instaló ninguna skill ni herramienta global.

**Dependencias añadidas**

| Paquete | Tipo | Motivo | Licencia |
|---|---|---|---|
| `maplibre-gl` 5.24 | Producción | Sustituye el script de unpkg (SEC-02) | BSD-3-Clause |
| `@electric-sql/pglite` 0.6 | Desarrollo | Ejecutar el SQL real en las pruebas | Apache-2.0 |
| `@playwright/test` 1.65 | Desarrollo | Pruebas en navegador | Apache-2.0 |
| `axe-core` 4.14 | Desarrollo | Accesibilidad automática | MPL-2.0 (solo pruebas) |

**Retiradas:** 52 declaraciones sin uso (de 89 a 41 con las nuevas), entre ellas `react-leaflet`, `nitro`, los componentes Radix que nadie importaba y `tailwindcss-animate`. Ningún rango de versión cambió en las demás; el lockfile recoge arreglos compatibles de `npm audit fix`. Todo procede del registro oficial de npm y `package-lock.json` está sincronizado (`npm ci` correcto).

## 18. Cambios aplicados

Todo está en la rama `mejoras/auditoria-2026-12` de `Fiao.test`, **sin fusionar en `main` y sin desplegar**.

| Bloque | Qué cambió | Archivos principales | Prueba de regresión |
|---|---|---|---|
| Escrituras | Una clave por formulario; confirmar antes de dar error; enviar solo lo cambiado | `src/api/writes.js`, `src/lib/requestKey.js`, `src/lib/changedFields.js` | `web-data`, `flows.spec` |
| Sesión y red | No cerrar sesión por un corte; límites de tiempo; mensajes claros | `src/contexts/AuthContext.jsx`, `src/api/authClient.js`, `src/lib/supabaseFetch.js`, `src/lib/apiError.js` | `web-data`, `flows.spec` |
| Offline | Versión encadenada, reintentos, cambio de cuenta, cola visible | `src/offline/*`, `src/native/SyncStatus.jsx` | `engine`, `overlay`, `offline-sync` |
| Base de datos | Migración 004 y `schema.sql` equivalente | `supabase/` | `database` |
| Dinero e informes | Un solo reparto FIFO, redondeo como Postgres, topes, exportación | `src/lib/{credit,products,reports,reportExport}.js` | `credit`, `products`, `reports`, `forms` |
| Pantallas | Páginas divididas en piezas y cargadas bajo demanda | `src/pages`, `src/components/{auth,clients,credit,products,profile,shared}` | `pages.spec` |
| Accesibilidad y estilo | Foco, contraste, diálogos, títulos, tarjetas en teléfono | `src/index.css`, `src/lib/useDialog.js`, `src/components/PageTitle.jsx` | `pages.spec` |
| Idiomas | Claves completas, plurales y mensajes del servidor | `src/lib/translations.js` | `translations` |
| Versiones Android | `version_code` coherente y límite de tiempo | `api/` | `api` |
| Proyecto | Lint, tipos, CI, dependencias y documentación | `eslint.config.js`, `jsconfig.json`, `.github/workflows/deploy.yml`, `README.md`, `AGENTS.md` | Las propias comprobaciones |

**Decisiones**

- **Reglas financieras: sin cambios.** El saldo, el orden de pago, los límites y los estados son los mismos. Cambian dos cosas de la entrada: un importe ambiguo o imposible se rechaza, y saldar toda la deuda pide confirmación.
- **Contratos de RPC y RLS: sin cambios de firma ni de política de aislamiento.** La 004 añade permisos explícitos y un control de fecha.
- **Orden de publicación.** La web nueva funciona con la base actual (con la 001 y la 003) y la 004 funciona con las versiones ya instaladas. Se pueden publicar por separado.
- **Volver atrás.** El código, descartando los cambios. La 004 explica su reversión en la cabecera.

**Riesgos residuales**

- La sincronización está probada con el motor real y el SQL real, pero no en un teléfono.
- Hasta aplicar la 004, un fallo técnico dentro de `apply_sync_op` todavía puede quedar como rechazo definitivo (DB-02).
- El flujo implícito de acceso sigue activo (SEC-01).
- El cambio es amplio (88 archivos modificados o borrados y 62 nuevos; sin contar `package-lock.json`, unas 5900 líneas añadidas y 4100 retiradas). Conviene revisarlo por bloques.

**Cómo repetir las comprobaciones:** `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npx playwright install chromium`, `npm run test:e2e` y `npm run build`.
