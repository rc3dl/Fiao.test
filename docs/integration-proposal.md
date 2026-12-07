# Propuesta de integración

**Nada de esto se ha integrado.** La aprobación del propietario es el paso que autoriza una integración futura, y conviene hacerla por etapas, con el build real y revisión en un teléfono Android.

## Orden sugerido

| Etapa | Qué se traslada | Riesgo | Qué revisar antes de seguir |
|---|---|---|---|
| 1. Fundamentos | `src/styles/fiao-system.css`, su import en `main.jsx`, claves de navegación en `translations.js`, `BrandLogo` | Bajo (aditivo) | `npm run build`; que Android se vea igual (solo cambian los textos citados en el changelog) |
| 2. Shell web | `WebShell`, `navModel`, `ShellContext`, layout route en `App.jsx`, `Navbar` y `Footer` conscientes del shell | Medio | Tutorial completo en escritorio y móvil (`nav-links`, `nav-menu`, `theme-toggle`, `profile-link`); cajón y tooltips con teclado; rutas y `ProfileGate` |
| 3. Pantallas | Dashboard web, cabeceras y bordes de Clientes, Crédito, Informes, Perfil y Contacto, tabla de Productos, Setup, acceso, legales y 404 | Medio | Crear cliente, fiado, abono, producto y venta fiada; exportar PDF y Excel; WhatsApp manual; modo oscuro y EN |
| 4. Landing | `Home`, `PhoneMockup`, `DesktopDemo`, encabezado y pie públicos | Bajo | Hash de anclas, descarga APK solo con release válida, carga diferida del mapa |
| 5. Fotografía | Archivos aprobados, registro en `brandPhotos.js` y `docs/brand-assets.md` | Bajo | Licencia leída al descargar, alt real, peso y recortes responsive |

## Qué conviene hacer al integrar

- Llevar las reglas `.fx-shell main ...` de la capa "workspace" a los propios componentes o a clases de página, y retirar la capa.
- Capturar los viewports de `docs/QA-report.md` con el build real y sustituir las capturas aproximadas.
- Decidir si la maqueta de escritorio de la landing se sustituye por una captura real del Dashboard.

## Decisiones que necesito del propietario

1. **Fotografía**: aprobar la dirección y quién descarga las fotos (o si habrá fotos propias con consentimiento).
2. **Área de protección del logotipo** (un cuarto de la altura) y **altura mínima** (24 px): propuestas, pendientes de aprobación.
3. **Icono cuadrado** para favicon y app: el archivo de 64×64 no lo es; cualquier evolución del logotipo exige aprobación expresa.
4. **Umbrales** del shell (1024 y 1280 px) y la ubicación de Ayuda y Configuración.
5. **Mapa demostrativo**: ¿se mantiene como bloque secundario o se retira de la landing?
6. **Dependencias**: no se pidió ninguna. Para cifras tabulares fiables convendría comprobar en un navegador real si Poppins las expone.

## Fuera de alcance (según el PDF), siguen siendo hojas de ruta

Respaldo y restauración, importación CSV, reversos financieros y auditoría completa, almacenamiento, instalador Android con verificación de hash, y cualquier cambio de SQL, sincronización o autenticación.
Hallazgo para esa fase técnica: el PDF indica que `addFiado` y `addPayment` insertan directamente, pero en este ZIP pasan por `mutate()` con `record_id` (ver `docs/metrolist-matrix.md`).
