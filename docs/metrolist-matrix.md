# Matriz de patrones de Metrolist frente a FIA'O

**Alcance.** El PDF de auditoría de Metrolist no se adjuntó en esta sesión. Esta matriz recoge la comparación que trae el Prompt Maestro v1.1
(secciones E y F) y la contrasta con el ZIP en lo que se pudo comprobar. Metrolist es GPL-3.0: se toman patrones, nunca código.
La columna "Comprobado en el ZIP" indica lo verificado por lectura del código.

| Patrón de Metrolist | Estado en FIA'O | Ventaja real | Comprobado en el ZIP | Decisión para esta remodelación |
|---|---|---|---|---|
| Respaldo y restauración | No hay respaldo exportable ni restaurable del negocio. El PDF de informes no equivale a una copia de clientes, fiados, pagos y productos. | MUY ALTA | No hay código de backup ni restauración. | Fuera de alcance. Hoja de ruta técnica aparte (manifiesto, versión, checksum, validación, restauración en staging, retención). |
| Historial y eventos | `credit_entries` conserva fiados y pagos; `audit_log` existe para el flujo de sincronización. | MUY ALTA | `audit_log` en `supabase/schema.sql` y en `migrations/003`. | Solo se rediseña la presentación de los historiales existentes. Actor, motivo y reversos requieren una fase técnica aprobada. |
| Estadísticas e informes | `Reports.jsx` y `src/lib/reports.js` con periodos, filtros, tarjetas, gráficos, tabla y exportación a PDF y Excel. | ALTA, pero el núcleo ya existe | `reports.js`, `reportExport.js`, `xlsxWriter.js`, `jspdf` en `package.json`. | Se rediseñó la presentación con los mismos cálculos; el importe de la tabla va alineado a la derecha. No se crea un segundo módulo de analítica. |
| Diagnóstico y sincronización | Android tiene `SyncStatus.jsx`, `SyncBadge.jsx` y la hoja de sincronización. | ALTA | `src/native/SyncStatus.jsx`, `SyncBadge.jsx`. | **No se tocó** (sin dispositivo para probarlo). Hereda los tokens solo donde el CSS ya los usaba. |
| Actualizador Android | `updates.js` consulta la versión y valida la URL; `UpdateGate.jsx` avisa. No hay instalación silenciosa ni SHA-256. | ALTA | `src/native/updates.js`, `UpdateGate.jsx`. | **No se tocó.** Hash, descarga interna e instalación son trabajo nativo posterior. |
| Organización de ajustes | `Profile.jsx` agrupa datos del negocio, reglas de crédito, notificaciones, idioma y tema, y recorrido guiado. | MEDIA/BAJA ahora | `Profile.jsx`. | Solo orden visual de los grupos presentes (cabecera, paneles con borde). Sin registro complejo de opciones. |
| Gestión de almacenamiento | No hay gestor de archivos; los productos usan URL de imagen y los informes se exportan en local. | MEDIA a futuro | Sin código de almacenamiento propio. | No se implementa. |
| Importación CSV y Excel | Hay exportación de informes; no hay importación de clientes o productos. | MEDIA/ALTA como onboarding | Sin código de importación. | Hoja de ruta funcional independiente (mapeo de columnas, vista previa, validación, duplicados). No se crean botones sin backend. |
| CI/CD y publicación | `.github/workflows/deploy.yml` ejecuta `npm test`, lint, typecheck y build antes de desplegar la web. | ALTA para mantenimiento | `deploy.yml`: `npm ci`, `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. | Se conserva. No se publicó nada. |

## Otras recomendaciones del informe

| Tema | Estado comprobado | Decisión |
|---|---|---|
| Venta fiada desde inventario | `register_fiado_sale` existe como RPC (`migrations/001`, `schema.sql`). | No se tocó la RPC ni la pestaña de venta. |
| Idempotencia y cola offline | `addPayment` pasa por `mutate()` con `record_id` y `group` (cola de operaciones). **El PDF dice que `addFiado` y `addPayment` insertan directamente; en este ZIP no es así.** | Discrepancia señalada al propietario. No se alteraron contratos. |
| RLS, triggers y políticas | El SQL los contiene; el ZIP no prueba que producción tenga esa configuración. | No se tocó el SQL. |
| Sincronización | Cola, reintentos, pendientes y conflictos en `src/offline`. | No se tocó. |
