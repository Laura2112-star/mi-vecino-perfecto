# Activar el buzón de pedidos (unos 20 minutos)

El formulario de clientes (`pedido/`) guarda cada pedido en una hoja de Google y las fotos en
Google Drive. Esto se hace una sola vez, desde un ordenador, con la cuenta de Google que vaya a
llevar los pedidos (puede ser la de Sasha o una nueva del negocio).

## 1. Crear la hoja y pegar el programa
1. Entra en https://sheets.google.com con esa cuenta y crea una hoja en blanco.
   Ponle de nombre "Pedidos Mi Vecino Perfecto".
2. Menú **Extensiones > Apps Script**. Se abre una pestaña nueva con un editor.
3. Borra lo que haya y pega todo el contenido de `google/Codigo.gs`. Pulsa el icono de guardar.
4. Si los avisos deben llegar a otro email, cambia `mivecinoperfecto@gmail.com` en la línea `AVISAR_A`.

## 2. Preparar (una vez)
1. Arriba, en el desplegable de funciones, elige **configurar** y pulsa **Ejecutar**.
2. Google pide permisos: **Revisar permisos**, elige la cuenta. Saldrá "Google no ha verificado
   esta aplicación": pulsa **Configuración avanzada** > **Ir a ... (no seguro)** > **Permitir**.
   Es normal: el programa es vuestro y solo toca esta hoja, una carpeta de Drive y el email de avisos.
3. Abajo debe salir "Listo". En la hoja aparece una pestaña "Pedidos" y en Drive una carpeta
   "Fotos de pedidos - Mi Vecino Perfecto".

## 3. Publicarlo como aplicación web
1. Arriba a la derecha: **Implementar > Nueva implementación**.
2. En el engranaje de "Seleccionar tipo", elige **Aplicación web**.
3. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Pulsa **Implementar**.
4. Copia la **URL** de la Aplicación web (botón Copiar; termina en `/exec`) y mándasela a Claude
   para activar el formulario. Si la pierdes: Implementar > Gestionar implementaciones.
5. Vuelve al editor, elige la función **verCodigoApp** y pulsa **Ejecutar**. Abajo salen el código del buzón y el enlace de conexión listo para mandar.
   El "Código para la app" es la URL `/exec` + `?k=` + la clave. Va en la app de Sasha, en
   **Ajustes > Pedidos de la web**. No lo compartas: con él se pueden leer los pedidos.

## 4. Probar
Rellena el formulario con un pedido de prueba y una foto. En un minuto debe llegar el email,
aparecer una fila en la hoja y, al abrir la app con internet, una ficha nueva.

## Sincronización entre dispositivos (desde la versión 1.6 de la app)
El mismo programa guarda también los datos de la app (hojas "Datos" y "FotosApp", y la carpeta
"Fotos de la app - Mi Vecino Perfecto" en Drive), para que el PC y el iPhone vean lo mismo.
En cada dispositivo se pega el mismo "Código del buzón" en Ajustes. No hay que ejecutar nada más:
las hojas y la carpeta se crean solas la primera vez.

## Si se cambia el programa más adelante
**Implementar > Gestionar implementaciones > lápiz > Versión: Nueva versión > Implementar.**
Así la dirección no cambia.

## Límites (cuenta gratuita de Google, aproximados)
- 100 emails de aviso al día. Si se pasa, el pedido se guarda igual.
- Hasta 5 fotos por pedido. Las fotos y filas importadas se borran solas a los 90 días.
