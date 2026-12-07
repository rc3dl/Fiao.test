# Inventario de imágenes de marca

**Estado: PENDIENTE. La preview no incluye ninguna fotografía.**

Motivo: este entorno no tenía acceso a internet para descargar fotos con licencia, y el PDF prohíbe generar imágenes con IA,
usar ilustraciones generativas o enlazar fotos de terceros. En lugar de rellenar el hueco con algo inventado, la landing se
construyó para funcionar con y sin foto (ver "Cómo se conecta").

## Inventario (archivos incorporados)

| Archivo | URL original | Autor | Plataforma | Licencia consultada | Fecha de descarga | Uso | Nota de atribución |
|---|---|---|---|---|---|---|---|
| (ninguno todavía) | | | | | | | |

## Casillas previstas

| Nombre de archivo | Dónde se usa | Estado | Qué debe mostrar |
|---|---|---|---|
| `hero-shop-owner-wide` | Hero de la landing (ya conectado en `Home.jsx`, relación 4:3, con espacio negativo lateral) | PENDIENTE | Comerciante en su tienda, mirada natural, luz natural, sin marcas ni rótulos legibles |
| `shopkeeper-phone-portrait` | Demostración del producto (opcional) | PENDIENTE | Comerciante revisando su móvil en el mostrador, sin pantalla inventada |
| `customer-service-counter` | Cómo funciona (opcional) | PENDIENTE | Atención en caja, manos y gestos naturales |
| `store-interior-card` | Confianza (opcional) | PENDIENTE | Mini mercado o abarrotería, pasillos y mostrador |

Solo `hero-shop-owner-wide` está conectada. Las demás son sugerencias: no se añadieron fotos decorativas "por si acaso".

## Cómo se conecta

1. Descargar la foto de Pexels o Unsplash, **leer la licencia vigente en ese momento** y no enlazarla desde su CDN.
2. Guardar la versión optimizada en `src/assets/brand/` con nombre semántico. Para varios tamaños, `<nombre>-640.webp`, `<nombre>-1280.webp`,
   `<nombre>-1920.webp` (el componente arma el `srcset`). También se aceptan avif, jpg y jpeg. Conservar el original fuera del repositorio.
3. Registrar la foto en `src/lib/brandPhotos.js` con su texto alternativo en español e inglés y sus dimensiones. El texto debe
   describir lo que realmente muestra la imagen elegida.
4. Completar la tabla de inventario de arriba (archivo, URL, autor, plataforma, licencia, fecha, uso, atribución).
5. Revisar que la foto cumple lo de `docs/brand-sheet.md` (sección Fotografía).

Sin archivo, o si el archivo no carga, `BrandPhoto` no dibuja nada y el hero muestra la maqueta del teléfono con datos de demostración.
Se usa `src/assets/` en lugar de `public/` porque así Vite empaqueta y versiona la imagen, no hay peticiones a terceros y el
componente sabe en tiempo de compilación si existe.

## Reglas operativas (del PDF)

- No cargar fotos desde Pexels, Unsplash, Google Images ni un CDN temporal.
- No implicar que la persona fotografiada recomienda FIA'O ni presentarla como cliente, empleado o testimonio.
- Fotos propias de comerciantes reales: pedir consentimiento explícito para cada uso.
- Se permite recorte y ajuste tonal moderado; no alterar la escena.
- Imágenes fuera del primer viewport con carga diferida; ancho y alto o `aspect-ratio` definidos.
- Eliminar duplicados y pruebas antes de integrar.

## Búsquedas de partida (del PDF)

- Pexels: https://www.pexels.com/search/asian%20shopkeeper/ · https://www.pexels.com/search/asian%20grocery%20store/ · https://www.pexels.com/search/small%20grocery%20shop%20owner/
- Unsplash: https://unsplash.com/s/photos/local-shops · https://unsplash.com/s/photos/asian-grocery-store · https://unsplash.com/s/photos/shopkeeper
