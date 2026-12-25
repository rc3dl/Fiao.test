
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fiao.panama',
  appName: 'Fiao',
  webDir: 'dist',

  // Fondo rojo de FIA'O mientras carga la aplicación.
  backgroundColor: '#B91C1C',

  server: {
    androidScheme: 'https',
  },

  plugins: {
    // Barras del sistema visibles sobre el rojo, con iconos claros. 'css' da los márgenes a la página
    // y encoge el WebView con el teclado, para que nunca tape el campo ni el botón.
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },

    // Solo se ofrece Google, con el SDK del teléfono. Otro proveedor entraría por el navegador (src/api/authClient.js).
    // Sin esto el APK llevaría el SDK de Facebook sin usarlo, con sus permisos de publicidad.
    SocialLogin: {
      providers: { google: true, facebook: false, apple: true, twitter: true },
    },

    LocalNotifications: {
      smallIcon: 'ic_stat_fiao',
      iconColor: '#B91C1C',
    },
  },
};

export default config;
