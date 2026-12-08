/* Mi Vecino Perfecto: buzón de pedidos del formulario web.
   Va pegado en una hoja de Google (Extensiones > Apps Script). Ver google/INSTRUCCIONES.md.

   - El formulario (pedido/) envía cada pedido aquí: se guarda una fila y las fotos van a Drive.
   - Se avisa por email de cada pedido nuevo.
   - La app pide los pedidos nuevos con la clave secreta y luego los marca como importados.
   - Cada noche se borran los pedidos importados hace más de 90 días (fila y fotos).
   - Sincronización de la app entre dispositivos (PC, iPhone...): hojas "Datos" y "FotosApp". */

const AVISAR_A = 'mivecinoperfecto@gmail.com'; // email que recibe el aviso de cada pedido
const DIAS_GUARDAR = 90;                 // días que se guarda un pedido ya importado
const MAX_FOTOS = 5;
const MAX_FOTO_BYTES = 3 * 1024 * 1024;
const POR_LOTE = 5;                      // pedidos que se mandan a la app en cada petición

const HOJA = 'Pedidos';
/* Dirección de la Aplicación web (Implementar > Gestionar implementaciones). Es la misma que usa el formulario (pedido/config.js). */
const URL_APP = 'https://script.google.com/macros/s/AKfycbwMSZsbwlfVjrcIiDQKBjUWLw70gum03s4KY3jQOJR62l_SM5VN3l2jLcYvyP4stI1uXg/exec';
const COLS = ['id', 'recibido', 'nombre', 'telefono', 'localidad', 'direccion', 'servicios', 'descripcion', 'cuando', 'fotos', 'estado', 'importado', 'email'];
const SERVICIOS = ['Reparación / reforma', 'Albañilería', 'Electricidad', 'Fontanería', 'Pladur', 'Suelos', 'Carpintería', 'Impermeabilización', 'Pintura', 'Otro'];

/* ---------- 1. Ejecutar UNA vez: prepara la hoja, la carpeta de fotos y la clave ---------- */
function configurar() {
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) sh = ss.insertSheet(HOJA);
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold'); }
  if (!props.getProperty('CARPETA')) props.setProperty('CARPETA', DriveApp.createFolder('Fotos de pedidos - Mi Vecino Perfecto').getId());
  if (!props.getProperty('CLAVE')) props.setProperty('CLAVE', Utilities.getUuid().replace(/-/g, ''));
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'limpiar').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('limpiar').timeBased().everyDays(1).atHour(4).create();
  Logger.log('Listo. Ahora: Implementar > Nueva implementación > Aplicación web. Después ejecuta verCodigoApp.');
}

/* ---------- 2. Ejecutar después de implementar: muestra la clave para la app ---------- */
function verCodigoApp() {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  /* La dirección de la Aplicación web (termina en /exec). Desde el editor Google solo da la de pruebas (/dev), que no vale. */
  const url = URL_APP;
  const codigo = url + '?k=' + clave;
  Logger.log('Código del buzón (NO lo compartas): ' + codigo);
  Logger.log('Enlace de conexión para mandar a quien use la app: https://laura2112-star.github.io/mi-vecino-perfecto/#conectar=' + Utilities.base64EncodeWebSafe(codigo).replace(/=+$/, ''));
}

/* ---------- Recibir un pedido del formulario ---------- */
function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.action === 'sync' || d.action === 'putPhoto') return json(appPost(d));
    if (d.web) return json({ ok: true }); // campo trampa: solo lo rellenan los robots
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('envios') || 0);
    if (n >= 20) return json({ ok: false, error: 'Demasiados envíos seguidos. Prueba en unos minutos.' });
    cache.put('envios', String(n + 1), 600);

    const t = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
    const p = {
      nombre: t(d.nombre, 80), telefono: t(d.telefono, 30), localidad: t(d.localidad, 60), direccion: t(d.direccion, 150), email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t(d.email, 120)) ? t(d.email, 120) : '',
      servicios: (Array.isArray(d.servicios) ? d.servicios : []).filter((s) => SERVICIOS.indexOf(s) >= 0).join(', '),
      descripcion: t(d.descripcion, 2000), cuando: (Array.isArray(d.cuando) ? d.cuando : []).map((s) => t(s, 40)).join(', ')
    };
    if (!p.nombre || p.telefono.replace(/\D/g, '').length < 9 || !p.localidad || !p.servicios || !p.descripcion || d.privacidad !== true) {
      return json({ ok: false, error: 'Faltan datos obligatorios.' });
    }
    const id = Utilities.getUuid();
    const carpeta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA'));
    const fotos = [];
    (Array.isArray(d.fotos) ? d.fotos : []).slice(0, MAX_FOTOS).forEach((f, i) => {
      const bytes = Utilities.base64Decode(String(f.data || ''));
      if (!bytes.length || bytes.length > MAX_FOTO_BYTES) return;
      fotos.push(carpeta.createFile(Utilities.newBlob(bytes, 'image/jpeg', id.slice(0, 8) + '-' + (i + 1) + '.jpg')).getId());
    });

    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      hoja().appendRow([id, new Date(), p.nombre, "'" + p.telefono, p.localidad, p.direccion, p.servicios, p.descripcion, p.cuando, fotos.join(','), 'nuevo', '', p.email]);
      if (hoja().getRange(1, COLS.length).getValue() !== 'email') hoja().getRange(1, COLS.length).setValue('email').setFontWeight('bold');
    } finally { lock.releaseLock(); }

    try {
      MailApp.sendEmail(AVISAR_A, 'Pedido nuevo: ' + p.nombre + ', ' + p.localidad + ', ' + p.servicios,
        [p.nombre + ' · ' + p.telefono + (p.email ? ' · ' + p.email : ''), p.localidad + (p.direccion ? ', ' + p.direccion : ''), 'Servicio: ' + p.servicios,
          'Cuándo: ' + (p.cuando || '-'), 'Fotos: ' + fotos.length, '', p.descripcion, '', 'Abre la app de Mi Vecino Perfecto para verlo como ficha.'].join('\n'));
    } catch (err) { /* sin cupo de email: el pedido ya está guardado */ }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: 'No se ha podido guardar. Prueba otra vez.' });
  }
}

/* ---------- La app: pedir pedidos nuevos (action=list) y marcarlos (action=ack&ids=a,b) ---------- */
function doGet(e) {
  const q = (e && e.parameter) || {};
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!clave || q.k !== clave) return json({ ok: false, error: 'clave' });
  const sh = hoja();
  const filas = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COLS.length).getValues() : [];
  const C = (name) => COLS.indexOf(name);

  if (q.action === 'photo') return json(getPhoto(String(q.id || '')));

  if (q.action === 'ack') {
    const ids = String(q.ids || '').split(',').filter(Boolean);
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      filas.forEach((r, i) => {
        if (ids.indexOf(r[C('id')]) >= 0 && r[C('estado')] === 'nuevo') sh.getRange(i + 2, C('estado') + 1, 1, 2).setValues([['importado', new Date()]]);
      });
    } finally { lock.releaseLock(); }
    return json({ ok: true });
  }

  const nuevos = filas.filter((r) => r[C('estado')] === 'nuevo');
  const pedidos = nuevos.slice(0, POR_LOTE).map((r) => ({
    id: r[C('id')], recibido: Utilities.formatDate(new Date(r[C('recibido')]), 'Europe/Madrid', "yyyy-MM-dd'T'HH:mm"),
    nombre: r[C('nombre')], telefono: String(r[C('telefono')]), email: String(r[C('email')] || ''), localidad: r[C('localidad')], direccion: r[C('direccion')],
    servicios: r[C('servicios')], descripcion: r[C('descripcion')], cuando: r[C('cuando')],
    fotos: String(r[C('fotos')] || '').split(',').filter(Boolean).map((fid) => {
      try { return Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()); } catch (err) { return ''; }
    }).filter(Boolean)
  }));
  return json({ ok: true, pedidos: pedidos, quedan: Math.max(0, nuevos.length - pedidos.length) });
}

/* ---------- Cada noche: borra lo importado hace más de DIAS_GUARDAR días ---------- */
function limpiar() {
  const sh = hoja();
  if (sh.getLastRow() < 2) return;
  const filas = sh.getRange(2, 1, sh.getLastRow() - 1, COLS.length).getValues();
  const limite = Date.now() - DIAS_GUARDAR * 86400000;
  for (let i = filas.length - 1; i >= 0; i--) {
    const r = filas[i];
    const imp = r[COLS.indexOf('importado')];
    if (r[COLS.indexOf('estado')] !== 'importado' || !imp || new Date(imp).getTime() > limite) continue;
    String(r[COLS.indexOf('fotos')] || '').split(',').filter(Boolean).forEach((fid) => { try { DriveApp.getFileById(fid).setTrashed(true); } catch (err) { /* ya no está */ } });
    sh.deleteRow(i + 2);
  }
}

function hoja() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ================= Sincronización de la app entre dispositivos =================
   Cada trabajo (y los ajustes) es una fila de "Datos". Cada cambio lleva la hora del
   dispositivo (upd). Un dispositivo solo puede cambiar un pedido si partía de la última versión; si no, la recibe,
   junta los cambios y lo reintenta. "servidor" es un contador que crece con cada
   escritura: cada dispositivo pide lo que ha cambiado desde la última vez. */
const DATOS = 'Datos';
const DCOLS = ['id', 'tipo', 'upd', 'servidor', 'borrado'];
const TROZO = 45000;   // una celda admite 50.000 caracteres: el JSON se reparte en varias
const MAX_TROZOS = 20;

function hojaNueva(nombre, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nombre);
  if (!sh) { sh = ss.insertSheet(nombre); sh.appendRow(cols); sh.setFrozenRows(1); sh.getRange(1, 1, 1, cols.length).setFontWeight('bold'); }
  return sh;
}

function appPost(d) {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!clave || d.k !== clave) return { ok: false, error: 'clave' };
  if (d.action === 'putPhoto') return putPhoto(String(d.id || ''), String(d.data || ''));
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const sh = hojaNueva(DATOS, DCOLS);
    const n = sh.getLastRow() - 1;
    const width = Math.max(sh.getLastColumn(), DCOLS.length + 1);
    const filas = n > 0 ? sh.getRange(2, 1, n, width).getValues() : [];
    const pos = {};
    filas.forEach((r, i) => { pos[r[0]] = i; });
    const props = PropertiesService.getScriptProperties();
    let seq = Number(props.getProperty('SEQ') || 0);
    const rechazados = [];
    (Array.isArray(d.changes) ? d.changes : []).forEach((c) => {
      const id = String(c.id || '').slice(0, 80);
      if (!id) return;
      const i = pos[id];
      if (i !== undefined) {
        const actual = Number(filas[i][2]);
        /* Con "prev" (los pedidos): solo se acepta si el dispositivo partía de la versión que hay aquí.
           Si no, se le devuelve la de aquí para que junte los cambios y lo vuelva a mandar. */
        const viejo = c.prev !== undefined ? actual !== Number(c.prev) && actual !== Number(c.upd) : actual > Number(c.upd || 0);
        if (viejo) { rechazados.push(id); return; }
      }
      const texto = c.deleted ? '' : JSON.stringify(c.data || {});
      const trozos = [];
      for (let k = 0; k < texto.length && trozos.length < MAX_TROZOS; k += TROZO) trozos.push(texto.slice(k, k + TROZO));
      seq++;
      const fila = [id, String(c.tipo || 'job'), Number(c.upd || 0), seq, c.deleted ? 'si' : ''].concat(trozos);
      if (i !== undefined) {
        const vieja = filas[i];
        while (fila.length < vieja.length) fila.push('');
        filas[i] = fila;
        sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]);
      } else {
        pos[id] = filas.length; filas.push(fila);
        sh.getRange(filas.length + 1, 1, 1, fila.length).setValues([fila]);
      }
    });
    props.setProperty('SEQ', String(seq));
    const desde = Number(d.since || 0);
    const rows = filas.filter((r) => Number(r[3]) > desde || rechazados.indexOf(r[0]) >= 0).map((r) => {
      const texto = r.slice(DCOLS.length).join('');
      let data = null;
      if (r[4] !== 'si' && texto) { try { data = JSON.parse(texto); } catch (err) { data = null; } }
      return { id: r[0], tipo: r[1], upd: Number(r[2]), deleted: r[4] === 'si', data: data };
    });
    return { ok: true, cursor: seq, rows: rows };
  } finally { lock.releaseLock(); }
}

/* Fotos de la app: un archivo por foto en Drive, apuntado en la hoja "FotosApp" */
function carpetaFotosApp() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('CARPETA_APP');
  if (!id) { id = DriveApp.createFolder('Fotos de la app - Mi Vecino Perfecto').getId(); props.setProperty('CARPETA_APP', id); }
  return DriveApp.getFolderById(id);
}
function putPhoto(id, data) {
  if (!id || !data) return { ok: false, error: 'datos' };
  const bytes = Utilities.base64Decode(data);
  if (bytes.length > MAX_FOTO_BYTES) return { ok: false, error: 'grande' };
  const sh = hojaNueva('FotosApp', ['id', 'archivo']);
  const n = sh.getLastRow() - 1;
  const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map((r) => r[0]) : [];
  if (ids.indexOf(id) >= 0) return { ok: true };
  const f = carpetaFotosApp().createFile(Utilities.newBlob(bytes, 'image/jpeg', id + '.jpg'));
  sh.appendRow([id, f.getId()]);
  return { ok: true };
}
function getPhoto(id) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('FotosApp');
  if (!sh || sh.getLastRow() < 2) return { ok: false, error: 'no' };
  const r = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().find((x) => x[0] === id);
  if (!r) return { ok: false, error: 'no' };
  try { return { ok: true, data: Utilities.base64Encode(DriveApp.getFileById(r[1]).getBlob().getBytes()) }; } catch (err) { return { ok: false, error: 'no' }; }
}
