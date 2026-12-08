# Mi Vecino Perfecto (fase 1)

App web instalable (PWA) para organizar los trabajos de Michal. Funciona sin conexión
y guarda todo en el propio móvil. No hay servidor, base de datos ni cuentas.

## Archivos
- index.html, styles.css, app.js: la app.
- sw.js: guarda la app en el móvil para que abra sin cobertura. Sube VERSION al cambiar algo.
- manifest.webmanifest: nombre, icono, colores y "Compartir con" en Android.
- vendor/jspdf.umd.min.js: genera el PDF del presupuesto (jsPDF 4.2.1, licencia MIT).
- icons/: iconos de la app.

## Publicar
Sube la carpeta tal cual a cualquier alojamiento con HTTPS (GitHub Pages, Netlify,
Cloudflare Pages). Sin HTTPS no se puede instalar ni funciona sin conexión.

## Instalar en el móvil de Michal
- Android (Chrome): abrir el enlace, menú ⋮, "Instalar aplicación" o "Añadir a pantalla de inicio".
  Después, en WhatsApp: mantener pulsado un mensaje, Compartir, "Mi Vecino", y la ficha se rellena sola.
- iPhone (Safari): abrir el enlace, botón Compartir, "Añadir a pantalla de inicio".
  En iPhone no aparece en "Compartir con": se copia el mensaje y se pega en Nuevo.

## Datos
- Todo queda en el móvil. Copia de seguridad: Ajustes, "Hacer copia ahora" (archivo .json
  con trabajos, fotos y ajustes). Para recuperarla: Ajustes, "Recuperar una copia".
- Los datos del negocio (NIF, teléfono, forma de pago...) se rellenan en Ajustes. Mientras
  estén vacíos, el PDF sale sin ellos.
