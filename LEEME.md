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

## Idiomas
- La app se ve en eslovaco o en español: Ajustes > Idioma. Se elige sola según el idioma
  del móvil (español si el móvil está en español; si no, eslovaco) y se guarda por móvil.
- En eslovaco está todo lo que usa Michal.
- Lo que ve el cliente va en español: PDF del presupuesto, presupuesto por texto de WhatsApp,
  respuesta rápida, y los textos de Ajustes marcados "po španielsky" (forma de pago, señal,
  condiciones, nombre de la promoción).
- Los conceptos del presupuesto se eligen de una lista en eslovaco y se escriben en español.

## Návod na inštaláciu (pre Michala)
1. Otvor v mobile odkaz: https://laura2112-star.github.io/mi-vecino-perfecto/
2. Android (Chrome): menu ⋮ → „Inštalovať aplikáciu" alebo „Pridať na plochu".
   Potom vo WhatsAppe podrž správu od zákazníka → Zdieľať → „Mi Vecino" a karta sa vyplní sama.
3. iPhone (Safari): tlačidlo Zdieľať → „Pridať na plochu".
   Objednávku skopíruj vo WhatsAppe a vlož ju v appke do „Nová".
4. Najprv otvor Nastavenia a doplň svoje údaje. Raz týždenne sprav zálohu (Nastavenia → Zálohovať teraz).
