# Android de FIA'O — auditoría, arquitectura y estado

Diciembre de 2026. Punto de partida: `8961ed9`. Paquete `com.fiao.panama`, minSdk 24, targetSdk 36.

**En una frase:** la app sigue siendo React dentro de un WebView de Capacitor. Kotlin se ocupa de lo que el WebView no puede hacer: arranque, widget, compartir archivos, vibración y actualización. La pantalla de actualización es la única hecha en Compose.

## 1. Qué había al empezar

| Pieza | Estado encontrado | Dónde |
|---|---|---|
| Barra inferior, panel Más, inicio móvil, Atrás | Implementado (React) | `src/native/` |
| Compilación | Rota: el wrapper pedía un Gradle que no existe (404) | `android/gradle/wrapper/` |
| Arranque | Doble: splash de Android, destello crema y otra animación de 1.9 s en React | `SplashIntro.jsx`, `styles.xml` |
| Barras del sistema | Ocultas a propósito (`5b985b2`). Android tapaba el inicio de sesión con su aviso de pantalla completa | `native.js` |
| Teclado | No encogía la página: tapaba el botón de entrar | `capacitor.config.ts` |
| Letra | Poppins venía de internet; sin red salía Roboto | `index.html` |
| Actualizador | Parcial: abría el enlace del APK, sin progreso ni comprobación | `updates.js` |
| Informes PDF/Excel | No funcionaba: el WebView no descarga archivos creados en la página | `reportExport.js` |
| Recordatorio | Parcial: pedía permiso al abrir la app y no llevaba a ningún sitio | `notifications.js` |
| Vuelta de Google | Aceptaba tokens de cualquier enlace `com.fiao.panama://auth`, también si nadie había pedido entrar | `native.js` |
| Abrir sin red | Fiados podía dar error aunque hubiera copia local | `src/offline/index.js` |
| Apagón | **Mitigado, no resuelto**: Chrome daba por guardado un fiado sin red antes de escribirlo en el disco | `src/offline/idb.js` |
| Volver la red | Una pantalla en error se quedaba así hasta tocar «Intentar de nuevo» | `src/offline/index.js` |
| Widget, accesos del icono, Compose, Room, WorkManager | No existían | — |

## 2. Decisión

Se compararon las tres estrategias del plan.

| | Ventaja | Coste | Decisión |
|---|---|---|---|
| **1. Capacitor principal + pantallas Compose sueltas** | Cada pantalla nativa es opcional y se puede quitar | Un puente que mantener | **Sí**, solo cuando la pantalla gana algo |
| **2. Raíz Compose con vistas web dentro** | Navegación nativa | Dos historiales de Atrás, rehacer sesión y rutas, y ningún beneficio hasta terminar | No |
| **3. Capacitor + servicios nativos** | Riesgo bajo, valor inmediato | Las pantallas siguen siendo web | **Sí**, es la base |

Se eligió la 3, con la 1 para casos concretos.

**Por qué la primera pantalla Compose es la actualización** y no un panel de resumen: no necesita sesión ni datos de la tienda, el WebView no puede hacer ese trabajo, y si falla no toca el dinero. Un panel nativo repetiría `MobileDashboard` y las reglas de `lib/credit.js`.

**Material 3 Expressive:** evaluado y no incluido. FIA'O ya tiene sus formas (hoja con puntada, píldora, resaltador) y con Compose Foundation basta. Los componentes propios están en `marca/`.

```
Antes                              Ahora
MainActivity (Java)                MainActivity (Kotlin) ── splash de Android
└─ WebView: React                  ├─ WebView: React  ← pantallas, sesión, cola, reglas
   └─ IndexedDB ── Supabase        │   └─ IndexedDB ── Supabase
                                   ├─ plugin Fiao ← único puente propio
                                   │   ├─ total agregado ──► widget (Glance)
                                   │   ├─ informe ─────────► Compartir de Android
                                   │   └─ anuncio ─────────► ActualizarActivity (Compose)
                                   └─ accesos del icono, widget y avisos ──► ruta de React
```

## 3. Contratos

**Navegación**
- La entrada es siempre `MainActivity` (`singleTask`). El historial de Atrás es el de React.
- `ActualizarActivity` se abre encima. Atrás la cierra y React sigue donde estaba, porque el WebView no se destruye.
- Los enlaces internos son `com.fiao.panama://app/<destino>`, con cinco destinos: `panel`, `fiado`, `pago`, `clientes`, `productos` (`src/lib/appLink.js`). No llevan importes ni clientes y nunca registran nada. Cualquier otro se ignora.
- Ese destino no está declarado en el manifiesto como enlace público: solo lo abren el widget y los accesos del icono.

**Sesión**
- Es la de Supabase, guardada por el WebView. No hay segundo inicio de sesión ni copia en Kotlin.
- Ningún token pasa por el puente, los registros o los enlaces internos.
- La vuelta de Google solo se acepta si alguien tocó «Continuar con…» en ese teléfono en los últimos 15 minutos.

**Puente** (`src/native/bridge.js` ↔ `puente/FiaoPlugin.kt`)

| Método | Qué cruza |
|---|---|
| `appReady` | Nada: la primera pantalla ya está dibujada |
| `confirmHaptic` | Nada |
| `publishSummary` | Total pendiente y vencido en centavos, cuántos cambios faltan por subir, hora, idioma. Del día, con su fecha: cuántos clientes van atrasados, cuánto y cuántos vencen, cobrado y fiado |
| `clearSummary` | Nada: se cerró la sesión |
| `addWidget` | Nada: Android pregunta si lo pone |
| `shareFile` | Un PDF o Excel ya hecho; se valida tipo y nombre |
| `openUpdate` | Dirección, versión y novedades; se vuelve a validar en Kotlin |

**Datos**

| Dato | Dueño | Copias |
|---|---|---|
| Movimientos, clientes, productos | Supabase | IndexedDB, para leer sin red |
| Cambios sin subir | Cola en IndexedDB (`src/offline/engine.js`) | Ninguna |
| Totales de los widgets | Se calcula en React | `SharedPreferences` privadas; se borra al salir y a los dos días pide abrir la app |

**Cola sin conexión, tal como es.** Cada operación tiene `id` (la clave que evita duplicados), `seq` (orden), `type`, `payload`, `group`, `status` (`pending`, `syncing`, `applied`, `conflict`, `rejected`…), `attempts`, `next_try_at` y `last_error`. Se envía con la función `apply_sync_op`. Si falla, espera 4 s, 8 s, 16 s… hasta 5 minutos. Los conflictos y rechazos esperan a la persona y frenan lo que depende de ellos.

Todo lo que se guarda en el teléfono se escribe en el disco antes de darlo por bueno (`durability: "strict"`). No se debe quitar.

**Riesgo conocido:** si el teléfono se queda sin energía de golpe segundos después de anotar sin conexión, el cambio puede perderse. En el emulador, cortando la energía 5 s después de la venta, se conservó **3 de 5 veces**; las otras 2 Chrome dio la base por dañada y la borró, con la venta dentro. Ninguna se duplicó. Cerrar la app, matarla o actualizarla no pierde nada. No se sabe con qué frecuencia pasa en un teléfono: el disco del emulador no es fiable en esto. La solución completa sería guardar la cola fuera del WebView (la etapa de bandeja nativa, aplazada).

## 4. Capacidades

| Capacidad | Clasificación | Quién la ejecuta | Estado |
|---|---|---|---|
| Barra, panel Más, Atrás, hojas | Conservar | React | Probado en emulador |
| Barras del sistema, márgenes, teclado | Pulir | Capacitor + CSS | Probado en emulador |
| Arranque | Pulir | Android SplashScreen + `appReady` | Una sola animación |
| Vibración al guardar | Plugin | Kotlin | Se llama; no se puede sentir en un emulador |
| Compartir informes | Plugin | Kotlin | Probado con PDF y Excel |
| Accesos del icono: fiado, pago, clientes | Plugin | Android | Probado |
| Widgets (Te deben, Anotar rápido, Por cobrar, Tu día) | Glance | Kotlin | Probados en varios tamaños |
| Recordatorio de las 9:00 | Pulir | Plugin de Capacitor | Probado, también con la app cerrada |
| Actualización | Compose | Kotlin | Probada con casos buenos y malos |
| Cola en Room + WorkManager | Posponer | — | Ver abajo |
| Bloqueo con huella | Posponer | — | No aprobado |
| Material 3 Expressive, raíz Compose | Descartar | — | — |

**Por qué Room y WorkManager esperan.** WorkManager no puede leer IndexedDB, así que habría que mudar la cola entera. Hoy lo pendiente sobrevive a cerrar la app y a actualizarla, y sube al volver a abrirla. Mudar dinero de sitio es un cambio delicado que merece su propia etapa. Hay dos razones para hacerla: el apagón repentino (sección anterior) y que suba con la app cerrada. Entonces: copiar las operaciones con su mismo `id`, contar que están todas y solo después borrar la cola antigua, con un único escritor en todo momento.

**Límite del recordatorio.** Se calcula al abrir la app. Si pasan días sin abrirla, no se entera de los cambios: eso exige avisos desde un servidor.

## 5. Actualizador

1. React consulta la versión publicada y comprueba que el APK esté en el almacenamiento de FIA'O.
2. Kotlin valida otra vez la dirección y la versión.
3. Descarga con progreso. Si se corta, continúa donde iba.
4. Comprueba la huella SHA-256 (si se publicó), el paquete, **la firma**, que la versión sea mayor y la anunciada, y que el teléfono la soporte. Un archivo que falla se borra.
5. Android pide confirmación. No hay instalación silenciosa.

La garantía es la firma: tiene que ser la misma de la app instalada. La huella es una ayuda extra y se publica al final de la dirección: `https://…/fiao-1.0.8.apk#sha256=<64 caracteres>`. No hace falta tocar la base de datos.

## 6. Riesgos y vuelta atrás

| Riesgo | Señal | Qué hacer |
|---|---|---|
| Corte de energía con ventas sin subir | Falta un movimiento recién anotado | Volver a anotarlo; ver la sección de la cola |
| El splash no se va | Logo fijo | Se quita solo a los 8 s |
| El WebView tarda en pintar tras irse el splash | Sigue el mismo logo (`Portada.kt`) | Se funde al pintarse la página, o a los 1.5 s |
| Falla el widget | Texto neutro o cifra vieja | Quitar el `receiver` del manifiesto; la app no depende de él |
| Falla la pantalla de actualización | No abre | «Descargar con el navegador» sigue disponible |
| La reducción del APK borra algo que se pide por nombre | Falta un icono o un plugin | Añadirlo a `res/raw/keep.xml`, o `minifyEnabled false` |
| WebView 140 o superior maneja los márgenes de otra forma | Contenido bajo las barras | Revisar `--sat` y `--sab` en `index.css` |

Una entrega se retira si se pierde o duplica un movimiento pendiente, si la sesión se cierra sola o si la app no abre. Un APK no puede bajar de versión: la vuelta atrás es publicar otro con número mayor y el código anterior.

## 7. Permisos y peso

- Se quitaron las alarmas exactas y los identificadores de publicidad que traía el SDK de Facebook, que no se usaba. Entrar con Facebook se retiró el 25-12-2026: Meta exige verificar un negocio.
- Se añadió uno: instalar actualizaciones de FIA'O. Android lo pide en el momento.
- Los de huella y credenciales vienen de las librerías de inicio con Google; el de servicio en primer plano, de Glance. FIA'O no los usa por su cuenta.
- APK de publicación reducido: **4.4 MB**.

## 8. Pruebas

Emulador Android 15 (API 35, WebView 124), datos ficticios y servidor simulado. APK final reducido, firmado con la clave de pruebas; el actualizador, con el APK de desarrollo.

| Prueba | Resultado |
|---|---|
| Arranque en frío hasta el inicio dibujado | 2.1–2.4 s |
| Venta sin red, matar la app, volver la red | Sube una sola vez |
| Actualizar con una venta sin subir | Sesión, venta y widget intactos |
| APK con otra firma, versión vieja, archivo roto, huella falsa | Rechazados, cada uno con su mensaje |
| Corte de energía 5 s después de una venta sin red | **Se conserva 3 de 5 veces** (ver el riesgo conocido) |
| Descarga cortada a la mitad | Continúa desde el mismo punto |
| Cancelar en el diálogo de Android | Vuelve a «Instalar» |
| Widget: claro, oscuro, letra grande, sin sesión, cifras ocultas | Correcto |
| Tocar el recordatorio, app abierta y cerrada | Lleva a la pantalla indicada |
| Enlace con sesión ajena | Ignorado |
| Teclado, Atrás, giro con formulario a medias | Correcto |
| Pruebas Kotlin y Android Lint | 7 pasan; 0 errores |

**Sin comprobar**
- Un teléfono real: tacto, vibración, batería y lanzadores de otras marcas.
- Lector de pantalla (TalkBack) en la pantalla de actualización y el widget.
- El APK firmado con la clave de FIA'O.
- Entrar con Google de verdad.
- WebView 140 o superior, y Android 7 a 14.
- La hora exacta del recordatorio: Android puede retrasarlo hasta una hora.

## 9. Qué sigue

| Fase del plan | Estado |
|---|---|
| A. Auditoría · B. Pulido · C. Compose piloto · D. Widget · E. Sistema · G. Actualizador | Hechas, con los límites de arriba |
| F. Cola nativa | Pospuesta |
| H. Más pantallas en Compose | Una a una y solo si la web se queda corta. El registro de fiados y pagos, el último |

Fuentes: documentación oficial de Android (Glance, Compose, SplashScreen, PackageInstaller, Kotlin integrado en AGP) y de Capacitor (SystemBars).
