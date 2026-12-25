# Estado del proyecto y compatibilidad de Supabase

**Documento de referencia del repositorio Fiao.test.**  
Actualizado: 25 de diciembre de 2026 (003a aplicada en la base real).

## 1. Papel de cada repositorio

- **`rc3dl/Fia-O`** es el repositorio original y oficial.
- **`rc3dl/Fiao.test`** (este) sirve para probar los cambios y comprobar que todo funciona. No sustituye a `Fia-O`.

El 24 de diciembre de 2026, antes de las mejoras de la auditoría, los dos tenían el mismo código y el mismo SQL, salvo el mapa de tiendas de la portada, que solo está aquí. Todavía no se ha definido cómo pasan los cambios de este repositorio a `Fia-O`.

Antes de publicar una versión, se deben ejecutar las comprobaciones disponibles en el proyecto (pruebas, lint, typecheck y build) y revisar sus resultados. Que las pruebas hayan pasado anteriormente no garantiza que sigan pasando después de cambios nuevos.

## 2. Compatibilidad de la base de datos

Fiao.test incorpora sincronización offline y ventas fiadas idempotentes. Estas funciones requieren que el esquema de Supabase corresponda a esta versión del cliente.

### Migraciones importantes

Este es el orden, y lo que tiene el proyecto real a 25 de diciembre de 2026:

| Migración | En la base real | Nota |
|---|---|---|
| `001_idempotent_fiado_sale.sql` | Aplicada | |
| `002_whole_units_and_fifo_view.sql` | No | No hace falta aplicarla aparte: la 003 ya la incluye |
| `003a_server_guards.sql` | **Aplicada el 25-12-2026** | Partes de la 003 y la 004 que no tocan filas ni columnas |
| `003_sync_and_archive_guards.sql` | **No** | Espera a un APK posterior al 1.0.8 en todos los teléfonos |
| `004_grants_and_sync_errors.sql` | **No** | Después de la 003 |

Mientras falte la 003, la app Android guarda y envía los cambios en su modo antiguo, sin el historial central de sincronización, y el servidor sigue aceptando movimientos de clientes archivados.

### Qué se aplicó el 25 de diciembre de 2026

El dueño autorizó los cambios que no pudieran perder datos y fueran una mejora. El guardia de riesgo los clasificó:

- **003a: aplicada.** El servidor impide archivar un cliente con deuda, ningún movimiento queda con fecha futura, `client_balances` calcula lo vencido como la app, la hora de los mensajes de contacto la pone el servidor y hay seis índices nuevos. Las filas, los saldos, las políticas y los permisos quedaron idénticos (huellas comparadas dentro de la transacción; clientes, productos, movimientos y perfiles, también con otra lectura después). No lleva copia de datos porque no cambia ninguna fila: lo que reemplazó está en `supabase/rollback/003a_server_guards.sql`. No figura en el historial de migraciones de Supabase, porque se ejecutó como SQL.
- **003 y 004 completas: denegadas por ahora.** Con `apply_sync_op`, un APK 1.0.8 o anterior mostraría como rechazado un pago que sí se guardó, y la persona podría anotarlo dos veces. Además, la 003 rechazaría un movimiento sin enviar de un cliente archivado, y la base tiene dos.

Condiciones para la 003 y la 004: cada teléfono en uso con un APK que incluya `cf79973` y sin cambios pendientes, conflictos ni rechazos (el 1.0.8 publicado se compiló antes de ese arreglo y no sirve; hace falta uno nuevo, con número mayor); aplicar las dos en una sola transacción, porque la 003 sola da por definitivo un fallo pasajero; y la copia comprobada que se describe aquí abajo.

**Aplicar la 003 y la 004 es un cambio crítico sobre datos reales.** Necesita la aprobación expresa del dueño, una copia de seguridad comprobada, un recuento de filas y saldos antes y después, y un ensayo previo.

La 001 actualiza la RPC `register_fiado_sale` para recibir una clave de solicitud y evitar duplicar una venta cuando se reintenta. La 003 instala las protecciones de sincronización e historial, adapta `apply_sync_op` a la RPC idempotente y agrega las protecciones de archivo descritas en la migración.

La 004 no cambia firmas ni datos: un fallo técnico temporal deja la operación en la cola en vez de darla por rechazada, los permisos de cada tabla quedan escritos de forma explícita, no se admiten movimientos con fecha futura, la vista `client_balances` calcula lo vencido con la misma regla que la app (el saldo no cambia) y se crean `app_releases` y su bucket si faltan. Puede aplicarse antes o después de publicar la web y su cabecera explica cómo revertirla. **A 24 de diciembre de 2026 solo se ha probado en una base local en memoria; no se ha aplicado en ningún proyecto de Supabase.**

El código actual de `Fia-O` ya usa la firma nueva (desde el 14 de noviembre de 2026), así que estas migraciones son compatibles con él. Dejan de poder vender las versiones **anteriores a esa fecha**, por ejemplo un APK antiguo, porque llamaban a `register_fiado_sale` con cuatro argumentos.

### Procedimiento de transición recomendado

1. Confirmar qué versión de la web y de la app usa la base de datos y que ninguna es anterior al 14 de noviembre de 2026.
2. Hacer una copia de seguridad de la base de datos y revisar el estado actual de las migraciones.
3. Confirmar que la versión nueva de la aplicación y su cliente de ventas fiadas están listos para usar la RPC idempotente.
4. Aplicar las migraciones pendientes en el orden indicado, una sola vez y después de revisar su contenido.
5. Publicar la versión nueva y realizar pruebas reales controladas: iniciar sesión, registrar un producto, registrar una venta fiada desde inventario, comprobar que baja el stock una sola vez y verificar el historial/sincronización.
6. No volver a usar una versión anterior al 14 de noviembre contra esa misma base de datos.

No ejecutar todo `supabase/schema.sql` sobre una base de datos que ya contiene datos. Ese archivo completo es para crear un proyecto nuevo; en una base existente se aplican únicamente las migraciones pendientes y revisadas.

## 3. Migraciones y estado del entorno

Los archivos SQL versionados en `supabase/migrations/` son la referencia reproducible del esquema que necesita el código. El estado real del proyecto Supabase puede contener objetos creados manualmente o migraciones que no estén versionadas todavía.

En la revisión del 14 de noviembre de 2026, el proyecto Supabase usado por FIA'O ya tenía la tabla `public.app_releases`, su política de lectura de publicaciones y el bucket público `app-releases`. Desde la migración 004 esa configuración está versionada (sección 15 de `schema.sql` para proyectos nuevos). La migración solo crea lo que falte: compara antes las políticas reales con las del archivo.

El estado de la tabla de la sección 2 es una foto de esa fecha: vuelve a leerlo antes de aplicar nada, porque aquí no se actualiza solo.

## 4. Reglas para evitar incompatibilidades

- Mantener las migraciones SQL junto al código que las necesita.
- No cambiar la firma de una RPC sin actualizar todos sus clientes y sus pruebas.
- No aplicar migraciones destructivas directamente al proyecto con datos sin copia de seguridad y revisión.
- No usar `schema.sql` como si fuera una actualización incremental.
- Probar la aplicación con el mismo esquema de Supabase que tendrá producción.
- No guardar claves `service_role`, contraseñas, tokens ni archivos de firma Android en Git.
- Registrar en este documento cualquier cambio que altere la compatibilidad entre el cliente y Supabase.

## 5. Publicar no actualiza las apps instaladas

Los datos están en Supabase, no en los repositorios. Al publicar solo cambia el código y, cuando corresponda, el esquema que ese código necesita.

Si todavía hay instalaciones antiguas de Android en uso, deben actualizarse a una versión compatible antes de aplicar las migraciones. No se debe asumir que cambiar GitHub Pages o el repositorio actualiza automáticamente los APK ya instalados.
