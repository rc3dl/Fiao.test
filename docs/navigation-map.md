# Mapa de navegación (PREVIEW)

Las rutas, los parámetros y los guards de React Router **no cambian**. Solo cambian las etiquetas y la agrupación visual.

## Sitio público

```
/                      Landing (siete secciones)
  #inicio              Hero
  #producto            Demostración del producto
  #funciones           Funciones (cuatro grupos)
  #como-funciona       Cómo funciona (cuatro pasos)
  #preguntas           Preguntas frecuentes (incluye "¿Cómo instalo la app Android?" en #instalar-android)
  #android             Cierre con CTA; el bloque de descarga solo aparece si hay una versión publicada y de confianza
/login  /register  /forgot-password  /reset-password
/privacy  /terms
```

Encabezado público: Qué es FIA'O (#inicio), Funciones, Cómo funciona, Ayuda (#preguntas), idioma, Iniciar sesión y un CTA principal (Crear cuenta).
Los enlaces del pie siguen apuntando a `/#funciones`, `/#como-funciona`, `/#android` y `/#preguntas`.

## Área autenticada (web)

```
Barra lateral (principal)            Ruta
  Inicio                             /dashboard
  Fiados y pagos                     /credit
  Clientes                           /clients
  Productos e inventario             /products
  Informes                           /reports
Barra lateral (secundaria)
  Ayuda                              /contact
  Configuración                      /profile
Fuera del shell
  /setup                             Alta inicial del negocio
```

### Cambios de etiqueta y agrupación

| Antes (orden de la barra roja) | Ahora | Ruta |
|---|---|---|
| Inicio | Inicio | /dashboard |
| Créditos | Fiados y pagos | /credit |
| Productos | Productos e inventario | /products |
| Clientes | Clientes (sube a tercer lugar) | /clients |
| Informes | Informes | /reports |
| Contacto | Ayuda (grupo secundario) | /contact |
| Perfil (enlace de usuario) | Configuración (grupo secundario) | /profile |

### Comportamiento responsive

| Ancho | Navegación |
|---|---|
| menos de 1024 px | Cajón (drawer) abierto desde el botón de menú; incluye tema, tutorial, Ayuda y Configuración |
| 1024 a 1279 px | Rail de iconos con tooltips accesibles |
| 1280 px o más | Barra lateral completa; se puede contraer a rail (preferencia guardada en este navegador) |

Android (`IS_NATIVE`) no pasa por el shell: conserva `MobileShell`, el dock inferior y la hoja "Más".
