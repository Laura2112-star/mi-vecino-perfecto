/* Formulario de pedidos de Mi Vecino Perfecto: envía el pedido al buzón de Google (ver google/). */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $('#form');
  const MAX_FOTOS = 5;
  let fotos = []; /* base64 JPEG ya reducidas */

  /* Promoción: hasta el 15 de diciembre de 2026 incluido (hora de Madrid) */
  const hoyMadrid = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const promo = hoyMadrid <= '2026-12-15';
  $('#promo').hidden = !promo;
  $('#graciasPromo').hidden = !promo;

  function reducir(file, max = 1280, q = 0.8) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const r = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', q));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('foto')); };
      img.src = url;
    });
  }

  $('#fotos').addEventListener('change', async (e) => {
    const files = [...e.target.files].slice(0, MAX_FOTOS);
    fotos = []; $('#thumbs').innerHTML = '';
    for (const f of files) {
      try {
        const data = await reducir(f);
        fotos.push(data.split(',')[1]);
        const im = document.createElement('img'); im.src = data; im.alt = 'Foto ' + fotos.length; $('#thumbs').appendChild(im);
      } catch (err) { /* foto que no se puede leer: se ignora */ }
    }
    if (e.target.files.length > MAX_FOTOS) mostrarError('Solo se envían las 5 primeras fotos.');
  });

  /* Al corregir un campo se quita el rojo */
  form.addEventListener('input', (e) => {
    const box = e.target.closest('fieldset') || e.target;
    if (box.getAttribute('aria-invalid') === 'true') box.setAttribute('aria-invalid', 'false');
    if (!form.querySelector('[aria-invalid="true"]')) mostrarError('');
  });

  function mostrarError(t) { const el = $('#error'); el.textContent = t; el.hidden = !t; }
  const marcados = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((i) => i.value);

  function validar() {
    const faltan = [];
    const set = (el, bad) => { el.setAttribute('aria-invalid', bad ? 'true' : 'false'); if (bad) faltan.push(el); };
    set($('#nombre'), !$('#nombre').value.trim());
    set($('#telefono'), $('#telefono').value.replace(/\D/g, '').length < 9);
    set($('#email'), !!$('#email').value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($('#email').value.trim()));
    set($('#localidad'), !$('#localidad').value);
    set($('#descripcion'), !$('#descripcion').value.trim());
    const sinServ = !marcados('servicios').length;
    $('#servicios').setAttribute('aria-invalid', sinServ ? 'true' : 'false');
    if (sinServ) faltan.push($('#servicios input'));
    set($('#privacidad'), !$('#privacidad').checked);
    return faltan;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    mostrarError('');
    const faltan = validar();
    if (faltan.length) {
      mostrarError($('#privacidad').checked || faltan.length > 1 ? 'Revisa los campos marcados en rojo.' : 'Para enviar el pedido tienes que aceptar la política de privacidad.');
      faltan[0].focus(); return;
    }
    if (!window.PEDIDOS_URL) { mostrarError('El formulario aún no está activo. Vuelve a intentarlo en unos días.'); return; }
    const datos = {
      nombre: $('#nombre').value.trim(), telefono: $('#telefono').value.trim(), email: $('#email').value.trim(), localidad: $('#localidad').value,
      direccion: $('#direccion').value.trim(), servicios: marcados('servicios'), descripcion: $('#descripcion').value.trim(),
      cuando: marcados('cuando'), fotos: fotos.map((data) => ({ data })), privacidad: true, web: $('#web').value
    };
    const btn = $('#enviar'); btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      const r = await fetch(window.PEDIDOS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) });
      const res = await r.json();
      if (!res.ok) throw new Error(res.error || 'error');
      form.hidden = true; $('#gracias').hidden = false; $('#gracias').focus();
      window.scrollTo(0, 0);
    } catch (err) {
      mostrarError(err && err.message && err.message !== 'error' && !/fetch|network|JSON/i.test(err.message)
        ? err.message : 'No se ha podido enviar. Comprueba la conexión y vuelve a intentarlo.');
      btn.disabled = false; btn.textContent = 'Enviar pedido';
    }
  });
})();
