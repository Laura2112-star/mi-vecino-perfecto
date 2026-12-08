/* Mi Vecino Perfecto: app de trabajos para Michal.
   Todo se guarda en el propio móvil (IndexedDB). Sin servidor, sin cuentas. */
'use strict';

const APP_VERSION = '1.7.2';

/* ---------- Constantes ---------- */
/* Idioma de la pantalla: eslovaco (Michal) o español. Se guarda por móvil, no en la copia. */
let LANG = (() => { try { const v = localStorage.getItem('mvp:lang'); if (v === 'es' || v === 'sk') return v; } catch (e) { /* sin localStorage */ }
  return 'es'; /* Por ahora la usa Sasha: español por defecto. El eslovaco se elige en Ajustes > Idioma. */ })();
const L = (sk, es) => (LANG === 'es' ? es : sk);
const TXT = {
  sk: {
    ST: ['Nové', 'Obhliadka', 'Ponuka odoslaná', 'Prijaté', 'Prebieha', 'Hotové, nezaplatené', 'Zaplatené', 'Zrušené'],
    ST_SHORT: ['Nové', 'Obhliadka', 'Ponuka odoslaná', 'Prijaté', 'Prebieha', 'Nezaplatené', 'Zaplatené', 'Zrušené'],
    DAYS: ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'],
    DAYS_SHORT: ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'],
    MES: ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra']
  },
  es: {
    ST: ['Nuevo', 'Visita', 'Presupuesto enviado', 'Aceptado', 'En curso', 'Terminado, por cobrar', 'Cobrado', 'Descartado'],
    ST_SHORT: ['Nuevo', 'Visita', 'Presupuesto enviado', 'Aceptado', 'En curso', 'Por cobrar', 'Cobrado', 'Descartado'],
    DAYS: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    DAYS_SHORT: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    MES: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  }
};
let ST, ST_SHORT, DAYS, DAYS_SHORT, MES;
function applyLang() { ({ ST, ST_SHORT, DAYS, DAYS_SHORT, MES } = TXT[LANG]); document.documentElement.lang = LANG; }
applyLang();
const COL = [['#c2490a', '#ffffff'], ['#ffe9d6', '#8c380b'], ['#e6edf5', '#1f4468'], ['#d3eaed', '#0f4c55'], ['#0f4c55', '#ffffff'], ['#ffe9d6', '#8c380b'], ['#ebeff0', '#43565a'], ['#ebeff0', '#43565a']];
/* MONTHS (español) sirve para leer los mensajes de los clientes */
const KIND_SK = { 'Fontanería': 'Vodoinštalácia', 'Electricidad': 'Elektrina', 'Pladur': 'Sadrokartón', 'Suelos': 'Podlahy', 'Carpintería': 'Stolárske práce', 'Impermeabilización': 'Hydroizolácia (vlhkosť)', 'Albañilería': 'Murárske práce', 'Pintura': 'Maľovanie', 'Reforma': 'Rekonštrukcia', 'Otro': 'Iné' };
const kindLabel = (k) => (LANG === 'es' ? k : KIND_SK[k] || k);
/* Položky ponuky: Michal vyberá po slovensky, do PDF ide španielsky text */
const CONCEPTS = [['Materiál', 'Material'], ['Práca', 'Mano de obra'], ['Doprava', 'Desplazamiento'], ['Obhliadka a diagnostika', 'Visita y diagnóstico'], ['Demontáž', 'Desmontaje'], ['Montáž a inštalácia', 'Montaje e instalación'], ['Odvoz sutiny a odpadu', 'Retirada de escombros'], ['Upratovanie po práci', 'Limpieza final'], ['Maľovanie', 'Pintura'], ['Sadrokartón (dosky a profily)', 'Placas y perfiles de pladur'], ['Obklad a dlažba', 'Alicatado y solado'], ['Výmena vodovodnej batérie', 'Sustitución de grifo'], ['Oprava úniku vody', 'Reparación de fuga de agua'], ['Zásuvky a vypínače', 'Enchufes e interruptores'], ['Svietidlá', 'Lámparas y puntos de luz'], ['Laminátová podlaha', 'Suelo laminado'], ['Lišty', 'Rodapiés'], ['Hydroizolácia', 'Impermeabilización'], ['Oprava dverí', 'Ajuste y reparación de puerta'], ['Montáž poličiek a nábytku', 'Montaje de estanterías y muebles'], ['Oprava žalúzií', 'Reparación de persiana']];
const conceptSK = (t) => (CONCEPTS.find((c) => c[1] === t) || [])[0] || '';
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const KINDS = [
  ['Fontanería', /grifo|fuga|gotea|goteo|cisterna|tuber|desag|ducha|wc|v[aá]ter|inodoro|lavabo|fregadero|termo|calentador|atasc|agua/i],
  ['Electricidad', /enchufe|\bluz\b|luces|l[aá]mpara|cable|diferencial|interruptor|plafon|plaf[oó]n|led|cuadro el[eé]ctrico|salta(n)? los plomos|automático/i],
  ['Pladur', /pladur|tabique|falso techo/i],
  ['Suelos', /suelo|tarima|parquet|laminado|vin[ií]lico|rodapi/i],
  ['Carpintería', /puerta|armario|estanter|persiana|madera|bisagra|cerradura|mueble|cajón|cajon|ventana|balda/i],
  ['Impermeabilización', /humedad|gotera|terraza|tejado|filtra|impermeab|cubierta/i],
  ['Albañilería', /azulejo|pared|ladrillo|obra|baldosa|alicatad|grieta|yeso|cemento|muro|enfoscad/i],
  ['Pintura', /pintar|pintura|pared(es)? (blanca|de color)|gotel[eé]/i],
  ['Reforma', /reforma|reformar|cocina entera|baño entero/i]
];
const DEFAULT_ZONES = ['Pozuelo de Alarcón', 'Majadahonda', 'Las Rozas', 'Boadilla del Monte', 'Villaviciosa de Odón', 'Aravaca', 'Villanueva de la Cañada', 'Villanueva del Pardillo', 'Brunete', 'Torrelodones', 'Galapagar', 'Collado Villalba', 'Móstoles', 'Alcorcón', 'Leganés', 'Fuenlabrada', 'Navalcarnero', 'Sevilla la Nueva', 'Moncloa', 'Casa de Campo', 'Madrid'];
/* Alias cortos para encontrar la zona en el texto */
const ZONE_ALIASES = { 'pozuelo': 'Pozuelo de Alarcón', 'boadilla': 'Boadilla del Monte', 'majada': 'Majadahonda', 'villaviciosa': 'Villaviciosa de Odón', 'rozas': 'Las Rozas', 'villanueva de la cañada': 'Villanueva de la Cañada', 'pardillo': 'Villanueva del Pardillo', 'villalba': 'Collado Villalba', 'torre': 'Torrelodones' };

const DEFAULT_SETTINGS = {
  biz: 'Mi Vecino Perfecto',
  owner: 'Michal',
  phone: '', email: '', nif: '', addr: '', web: '',
  ivaDefault: 21,
  rate: '', travel: '',
  payment: '', deposit: '',
  validity: 30,
  conditions: '',
  zones: DEFAULT_ZONES.join('\n'),
  promoOn: true,
  promoName: 'Descuento Santa Michal',
  promoPct: 20,
  promoBookBy: '2026-12-15',
  promoFrom: '2027-01-01',
  promoTo: '2027-02-28',
  waReply: '¡Hola! Gracias por escribir a Mi Vecino Perfecto. Para darte cita, dime por favor: nombre, teléfono, dirección, qué necesitas (si puedes, con una foto) y qué días te vienen bien.',
  quoteCounter: 0,
  lastBackup: '',
  ordersUrl: '', /* código del buzón de pedidos de la web (Ajustes) */
  ordersChecked: ''
};
/* Ajustes que faltan por rellenar (se avisan en la app) */
const REQUIRED = [['phone', ['telefón', 'teléfono']], ['nif', ['NIF', 'NIF']], ['payment', ['spôsob platby', 'forma de pago']], ['email', ['e-mail', 'correo']]];

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const todayISO = () => iso(new Date());
const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const round2 = (n) => Math.round(n * 100) / 100;
const eur = (n) => round2(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const longDate = (s) => { const d = parseISO(s); return DAYS[d.getDay()] + ' ' + d.getDate() + L('. ', ' de ') + MES[d.getMonth()]; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const shortDate = (s) => { const d = parseISO(s); return DAYS_SHORT[d.getDay()] + ' ' + d.getDate() + L('. ' + (d.getMonth() + 1) + '.', ' ' + MES[d.getMonth()].slice(0, 3)); };
const skDate = (s) => { const d = parseISO(s); return L(d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(), fmtDate(s)); };
const fmtDate = (s) => { const d = parseISO(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const digits = (s) => String(s || '').replace(/\D/g, '');
const waNumber = (phone) => { let d = digits(phone); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9) d = '34' + d; return d; };
/* En el ordenador va directo a WhatsApp Web (sin la página intermedia de wa.me); en el móvil abre la app de WhatsApp */
const isMobile = () => /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const waURL = (phone, text) => {
  const n = phone ? waNumber(phone) : '';
  if (isMobile()) return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
  return 'https://web.whatsapp.com/send?' + (n ? 'phone=' + n : '') + (text ? (n ? '&' : '') + 'text=' + encodeURIComponent(text) : '');
};

/* ---------- Almacenamiento ---------- */
const DB = (() => {
  let db = null, mode = 'idb';
  const mem = {};
  function open() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('mi-vecino-perfecto', 1);
        req.onupgradeneeded = () => { const d = req.result; d.createObjectStore('kv'); d.createObjectStore('photos'); };
        req.onsuccess = () => { db = req.result; resolve(); };
        req.onerror = () => { mode = 'ls'; resolve(); };
      } catch (e) { mode = 'ls'; resolve(); }
    });
  }
  function tx(store, fn, rw) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, rw ? 'readwrite' : 'readonly');
      const r = fn(t.objectStore(store));
      t.oncomplete = () => resolve(r && r.result);
      t.onerror = () => reject(t.error);
    });
  }
  const lsGet = (k) => { try { const v = localStorage.getItem('mvp:' + k); return v ? JSON.parse(v) : undefined; } catch (e) { return mem[k]; } };
  const lsSet = (k, v) => { try { localStorage.setItem('mvp:' + k, JSON.stringify(v)); } catch (e) { mem[k] = v; } };
  return {
    open,
    get mode() { return mode; },
    async get(k) { if (mode !== 'idb') return lsGet(k); return tx('kv', (s) => s.get(k)); },
    async set(k, v) { if (mode !== 'idb') return lsSet(k, v); return tx('kv', (s) => s.put(v, k), true); },
    async getPhoto(id) { if (mode !== 'idb') return mem['p:' + id]; return tx('photos', (s) => s.get(id)); },
    async setPhoto(id, blob) { if (mode !== 'idb') { mem['p:' + id] = blob; return; } return tx('photos', (s) => s.put(blob, id), true); },
    async delPhoto(id) { if (mode !== 'idb') { delete mem['p:' + id]; return; } return tx('photos', (s) => s.delete(id), true); },
    async allPhotos() {
      if (mode !== 'idb') return Object.keys(mem).filter((k) => k.startsWith('p:')).map((k) => [k.slice(2), mem[k]]);
      const keys = await tx('photos', (s) => s.getAllKeys());
      const out = [];
      for (const k of keys) out.push([k, await this.getPhoto(k)]);
      return out;
    },
    async clearPhotos() { if (mode !== 'idb') { Object.keys(mem).forEach((k) => k.startsWith('p:') && delete mem[k]); return; } return tx('photos', (s) => s.clear(), true); }
  };
})();

/* ---------- Estado ---------- */
const S = { jobs: [], settings: { ...DEFAULT_SETTINGS }, filter: 0, search: '', weekOffset: 0, draft: null, pasteText: '' };
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 250); }
async function flush(fromSync) { clearTimeout(saveTimer); trackChanges(); try { await DB.set('jobs', S.jobs); await DB.set('settings', S.settings); await DB.set('sync', SY.st); if (!fromSync && hasDirty()) scheduleSync(); } catch (e) { toast(L('Nepodarilo sa uložiť. Je v mobile dosť miesta?', 'No se ha podido guardar. ¿Queda espacio en el móvil?')); } }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

const jobById = (id) => S.jobs.find((j) => j.id === id);
const zonesList = () => S.settings.zones.split(/\n|,/).map((z) => z.trim()).filter(Boolean);
const missingSettings = () => REQUIRED.filter(([k]) => !String(S.settings[k] || '').trim()).map(([, l]) => L(l[0], l[1]));

/* ---------- Promo y cálculos ---------- */
function promoAuto(j) {
  const p = S.settings;
  if (!p.promoOn) return false;
  const booked = j.bookedOn || j.createdAt || todayISO();
  if (booked > p.promoBookBy) return false;
  if (!j.date) return true;
  return j.date >= p.promoFrom && j.date <= p.promoTo;
}
const promoOn = (j) => (j.promo === null || j.promo === undefined ? promoAuto(j) : j.promo);
function promoReason(j) {
  const p = S.settings;
  const booked = j.bookedOn || j.createdAt || todayISO();
  const D = skDate;
  if (!p.promoOn) return L('Akcia je vypnutá v Nastaveniach.', 'La promoción está desactivada en Ajustes.');
  if (booked > p.promoBookBy) return L('Objednal ' + D(booked) + ', po termíne ' + D(p.promoBookBy) + '.', 'Reservó el ' + D(booked) + ', después del ' + D(p.promoBookBy) + '.');
  if (!j.date) return L('Objednal včas. Platí, ak bude práca od ' + D(p.promoFrom) + ' do ' + D(p.promoTo) + '.', 'Reservó a tiempo. Vale si el trabajo es entre el ' + D(p.promoFrom) + ' y el ' + D(p.promoTo) + '.');
  if (j.date >= p.promoFrom && j.date <= p.promoTo) return L('Objednal ' + D(booked) + ' a práca je ' + D(j.date) + '.', 'Reservó el ' + D(booked) + ' y el trabajo es el ' + D(j.date) + '.');
  return L('Práca je ' + D(j.date) + ', mimo termínu akcie.', 'El trabajo es el ' + D(j.date) + ', fuera de las fechas de la promoción.');
}
function sums(j) {
  const sub = j.lines.reduce((a, l) => a + num(l.e), 0);
  const pct = num(S.settings.promoPct);
  const disc = promoOn(j) ? sub * pct / 100 : 0;
  const base = sub - disc;
  const tax = base * num(j.iva) / 100;
  return { sub: round2(sub), disc: round2(disc), base: round2(base), tax: round2(tax), total: round2(base + tax), pct };
}

/* ---------- Leer el mensaje de WhatsApp (sin IA) ---------- */
function cleanPaste(text) {
  /* Quita las cabeceras de WhatsApp tipo "[12/12/26, 10:31] Marta:" o "12/12/26 10:31 - Marta:" */
  let sender = '';
  const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => {
    const m = l.match(/^\s*\[?\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?\s?m\.?)?\]?\s*(?:-\s*)?([^:]{1,40}):\s*(.*)$/i);
    if (m) { if (!sender) sender = m[1].trim(); return m[2]; }
    return l;
  });
  return { text: lines.join('\n').trim(), sender };
}
function parseMsg(raw) {
  const { text: m, sender } = cleanPaste(raw);
  const low = m.toLowerCase();
  const found = [];
  const NAME = "([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+(?:\\s+(?:de\\s+)?[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+){0,2})";
  let name = (m.match(new RegExp('(?:\\b[Ss]oy|[Mm]e llamo|[Mm]i nombre es|[Dd]e parte de|[Ll]e escribe|[Tt]e escribe)\\s+' + NAME)) || [])[1] || '';
  if (!name) { const sig = m.match(new RegExp('(?:[Gg]racias|[Uu]n saludo|[Ss]aludos|[Aa]tentamente)[,.!]*\\s*\\n?\\s*' + NAME + '\\s*$')); if (sig) name = sig[1]; }
  if (!name && sender && !/^\+?\d[\d\s]+$/.test(sender)) name = sender;
  if (name) found.push('meno');
  let phone = ((m.match(/(?:\+34|0034)?[\s.-]?[6789](?:[\s.-]?\d){8}\b/) || [])[0] || '').trim();
  if (!phone && sender && /^\+?\d[\d\s]+$/.test(sender)) phone = sender;
  if (phone) { phone = phone.replace(/^(\+34|0034)[\s.-]?/, ''); const d = digits(phone); phone = d.length === 9 ? d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : phone; found.push('telefón'); }
  const email = (m.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0] || '';
  if (email) found.push('e-mail');
  const zl = zonesList();
  let zone = zl.filter((z) => low.includes(z.toLowerCase())).sort((a, b) => b.length - a.length)[0] || '';
  if (!zone) { const k = Object.keys(ZONE_ALIASES).find((a) => new RegExp('\\b' + a + '\\b', 'i').test(m)); if (k) zone = ZONE_ALIASES[k]; }
  if (zone) found.push('obec');
  const addrM = m.match(/\b((?:c\/|calle|c\.|avda\.?|avenida|av\.|plaza|pza\.?|paseo|p[oº]\.|camino|ronda|travesía|urbanizaci[oó]n|urb\.)\s*[^,.\n]{2,60}?(?:,?\s*(?:n[ºo°.]?\s*)?\d+[a-zA-Z]?)(?:[,\s]+(?:\d+[ºª]?\s*[a-zA-Z]?|portal\s*\d+|piso\s*\d+|bajo|ático|esc\.?\s*\w+)){0,3})/i);
  const addr = addrM ? addrM[1].trim() : '';
  if (addr) found.push('adresa');
  const k = KINDS.find((x) => x[1].test(m));
  if (k) found.push('druh práce');
  const sentences = m.split(/(?<=[.!?¡¿])\s+|\n+/).map((x) => x.replace(/^[¡¿\s]+/, '').trim()).filter(Boolean);
  const isGreeting = (x) => /^(hola|buenas|buenos d[ií]as|buenas tardes|buenas noches)\b[^a-z]*$/i.test(x) || /^(hola|buenas)[,!. ]+(michal|soy|me llamo)/i.test(x);
  let title = (k && sentences.find((x) => k[1].test(x) && !/^(soy|me llamo)/i.test(x))) || sentences.find((x) => !isGreeting(x) && !/^(soy|me llamo|mi tel|mi n[uú]mero)/i.test(x)) || '';
  title = title.replace(/^(hola|buenas)[^,.!]*[,.!]\s*/i, '').replace(/[.!]+$/, '');
  if (title.length > 80) title = title.slice(0, 77).replace(/\s+\S*$/, '') + '…';
  title = title ? cap(title) : (k ? k[0] : '');
  /* Disponibilidad: días, franjas, fechas */
  const avail = [];
  const dayRe = /\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|fin de semana|ma[nñ]ana|pasado ma[nñ]ana|esta semana|la semana que viene|pr[oó]xima semana)\b(?:\s+(?:por la\s+)?(ma[nñ]ana|tarde|noche|mediod[ií]a))?/gi;
  let dm; while ((dm = dayRe.exec(m))) avail.push(dm[0]);
  const dateRe = /\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b|\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/gi;
  while ((dm = dateRe.exec(m))) avail.push(dm[0]);
  const hourRe = /\b(?:a\s+las?|desde\s+las?|sobre\s+las?|antes\s+de\s+las?|despu[eé]s\s+de\s+las?)\s+\d{1,2}(?::\d{2})?(?:\s*h)?\b/gi;
  while ((dm = hourRe.exec(m))) avail.push(dm[0]);
  const availText = [...new Set(avail.map((a) => (LANG === 'sk' ? availSK(a.toLowerCase()) : a.toLowerCase())))].join(', ');
  if (availText) found.push('kedy môže');
  /* Fecha probable: primera fecha explícita "15 de enero" o "15/01" */
  let date = '';
  const dExp = m.match(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/i) || m.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (dExp) {
    const dd = Number(dExp[1]);
    const mm = isNaN(Number(dExp[2])) ? MONTHS.indexOf(dExp[2].toLowerCase()) : Number(dExp[2]) - 1;
    if (dd >= 1 && dd <= 31 && mm >= 0 && mm <= 11) {
      const now = new Date(); let y = now.getFullYear();
      if (dExp[3]) y = Number(dExp[3].length === 2 ? '20' + dExp[3] : dExp[3]);
      let cand = new Date(y, mm, dd);
      if (!dExp[3] && cand < addDays(now, -1)) cand = new Date(y + 1, mm, dd);
      date = iso(cand);
    }
  }
  return { name, phone, email, zone, addr, kind: k ? k[0] : 'Otro', title, avail: availText, date, found, msg: m };
}

const FOUND_ES = { 'meno': 'nombre', 'telefón': 'teléfono', 'e-mail': 'correo', 'obec': 'zona', 'adresa': 'dirección', 'druh práce': 'tipo', 'kedy môže': 'días' };
const foundLabel = (f) => L(f, FOUND_ES[f] || f);
/* Prekladá dni a časy zo španielčiny do slovenčiny */
function availSK(a) {
  const W = [[/pasado ma[nñ]ana/, 'pozajtra'], [/fin de semana/, 'cez víkend'], [/la semana que viene|pr[oó]xima semana/, 'budúci týždeň'], [/esta semana/, 'tento týždeň'],
    [/\blunes\b/, 'pondelok'], [/\bmartes\b/, 'utorok'], [/mi[eé]rcoles/, 'streda'], [/\bjueves\b/, 'štvrtok'], [/\bviernes\b/, 'piatok'], [/s[aá]bado/, 'sobota'], [/\bdomingo\b/, 'nedeľa'],
    [/(por la\s+)?tarde/, 'poobede'], [/(por la\s+)?noche/, 'večer'], [/(al\s+)?mediod[ií]a/, 'na obed']];
  let out = a;
  const dm = a.match(/^(\d{1,2})\s+de\s+(\w+)$/);
  if (dm && MONTHS.includes(dm[2])) return dm[1] + '. ' + MES[MONTHS.indexOf(dm[2])];
  const hm = a.match(/^(a|desde|sobre|antes de|despu[eé]s de)\s+las?\s+(.+)$/);
  if (hm) return ({ a: 'o', desde: 'od', sobre: 'okolo', 'antes de': 'pred' }[hm[1]] || 'po') + ' ' + hm[2].replace(/\s*h$/, '') + ' h';
  if (/ma[nñ]ana$/.test(a) && a.includes(' ')) out = out.replace(/(por la\s+)?ma[nñ]ana$/, 'doobeda');
  else if (/^ma[nñ]ana$/.test(a)) return 'zajtra';
  for (const [re, sk] of W) if (typeof sk === 'string') out = out.replace(re, sk);
  return out.replace(/^ma[nñ]ana\b/, 'zajtra').replace(/\s+/g, ' ').trim();
}

/* ---------- Trabajos ---------- */
function newJob(d) {
  return {
    id: uid(), createdAt: todayISO(), bookedOn: todayISO(),
    name: d.name || '', phone: d.phone || '', email: d.email || '', zone: d.zone || '', addr: d.addr || '',
    kind: d.kind || 'Otro', title: d.title || d.kind || 'Trabajo', st: 0, date: d.date || '', h: '',
    notes: d.avail ? L('Môže: ', 'Disponibilidad: ') + d.avail : '', msg: d.msg || '',
    promo: null, iva: num(S.settings.ivaDefault), lines: [{ t: 'Material', e: '' }, { t: 'Mano de obra', e: '' }],
    photos: [], quoteNo: '', quoteDate: '', quoteNotes: '',
    log: d.msg ? [{ id: uid(), at: d.at || new Date().toISOString(), dir: 'in', ch: d.ch || 'whatsapp', text: d.msg }] : []
  };
}
const statusBadge = (j) => `<span class="badge" style="background:${COL[j.st][0]};color:${COL[j.st][1]}">${esc(ST_SHORT[j.st])}</span>`;
const whenText = (j) => (j.date ? shortDate(j.date) + (j.h ? ', ' + j.h : '') : L('Bez dátumu', 'Sin fecha'));
const placeText = (j) => [j.name || L('Bez mena', 'Sin nombre'), j.zone].filter(Boolean).join(', ');
const byWhen = (a, b) => ((a.date || '9999') + (a.h || '99')).localeCompare((b.date || '9999') + (b.h || '99'));

/* ---------- Rutas ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '') || 'hoy';
  const [screen, id] = h.split('/');
  return { screen, id };
}
const go = (hash) => { location.hash = '#' + hash; };

/* ---------- Pintar ---------- */
const ICONS = {
  hoy: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', trabajos: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', nuevo: 'M12 5v14M5 12h14',
  ajustes: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'
};
const TAB_LIST = () => [['hoy', L('Dnes', 'Hoy')], ['trabajos', L('Zákazky', 'Trabajos')], ['nuevo', L('Nová', 'Nuevo')], ['agenda', L('Kalendár', 'Agenda')], ['ajustes', L('Nastavenia', 'Ajustes')]];

function setHead(h, sub, back) {
  $('#heading').textContent = h;
  $('#subheading').textContent = sub || '';
  $('#back').hidden = !back;
  document.title = h + ' · Mi Vecino';
  $('#back').setAttribute('aria-label', L('Späť', 'Volver'));
}
function renderTabs(screen) {
  const active = { ficha: 'trabajos', presupuesto: 'trabajos', clientes: 'trabajos', cliente: 'trabajos', copia: 'ajustes' }[screen] || screen;
  $('#tabs').innerHTML = TAB_LIST().map(([id, label]) => `<button data-go="${id}" ${active === id ? 'aria-current="page"' : ''}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id]}"/></svg>${label}</button>`).join('');
}
const photoURLs = new Map();
function render() {
  const { screen, id } = route();
  renderTabs(screen);
  const main = $('#main');
  const fn = SCREENS[screen] || SCREENS.hoy;
  main.innerHTML = fn(id);
  main.scrollTop = 0;
  if (screen === 'ficha') loadPhotos(id);
}

/* ---------- Historial de mensajes ---------- */
/* La app no puede leer WhatsApp ni el correo: apunta sola lo que se envía desde aquí,
   y lo que contesta el cliente se pega a mano. */
const CH = { status: ['Stav', 'Estado'], whatsapp: ['WhatsApp', 'WhatsApp'], email: ['E-mail', 'Correo'], call: ['Hovor', 'Llamada'], pdf: ['Ponuka PDF', 'Presupuesto PDF'], web: ['Web', 'Web'], note: ['Poznámka', 'Nota'] };
const chLabel = (c) => L(...(CH[c] || [c, c]));
function ensureLog(j) {
  if (!Array.isArray(j.log)) {
    j.log = [];
    if (j.msg) j.log.push({ id: uid(), at: (j.createdAt || todayISO()) + 'T09:00:00', dir: 'in', ch: j.webId ? 'web' : 'whatsapp', text: j.msg });
  }
  return j.log;
}
/* ---------- Estado automático ----------
   Solo avanza (nunca retrocede) y no toca los descartados. Sasha siempre puede cambiarlo a mano. */
function setStatus(j, st, auto = true) {
  if (j.st === 7 && auto) return false;
  if (auto && st <= j.st) return false;
  if (st === j.st) return false;
  j.st = st;
  ensureLog(j).push({ id: uid(), at: new Date().toISOString(), dir: 'note', ch: 'status', st, auto, text: '' });
  save();
  if (auto) toast(L('Stav sa zmenil: ', 'Estado cambiado a: ') + ST[st]);
  return true;
}
/* Al poner fecha o confirmar la cita: si aún no hay presupuesto es una visita; si ya lo había, el cliente ha aceptado */
const statusOnBooking = (j) => (j.st < 1 ? setStatus(j, 1) : j.st === 2 ? setStatus(j, 3) : false);
/* El día del trabajo pasa a "En curso"; los días anteriores no cuentan */
function dailyStatuses() {
  const td = todayISO();
  for (const j of S.jobs) if (j.st === 3 && j.date && j.date <= td) { j.st = 4; ensureLog(j).push({ id: uid(), at: new Date().toISOString(), dir: 'note', ch: 'status', st: 4, auto: true, text: '' }); save(); }
}
/* Trabajos con fecha pasada que siguen "En curso": se pregunta en Hoy */
const askDone = () => { const td = todayISO(); return S.jobs.filter((j) => j.st === 4 && j.date && j.date < td && j.askedOn !== td).sort(byWhen); };
function logAdd(j, dir, ch, text) { ensureLog(j).push({ id: uid(), at: new Date().toISOString(), dir, ch, text: String(text || '') }); save(); }
const fmtWhen = (at) => { const d = new Date(at); if (isNaN(d)) return ''; return L(d.getDate() + '. ' + (d.getMonth() + 1) + '.', d.getDate() + '/' + (d.getMonth() + 1)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
function logHTML(items, withJob) {
  if (!items.length) return `<p class="muted small">${L('Zatiaľ žiadne správy.', 'Todavía no hay mensajes.')}</p>`;
  return `<div class="log">${items.slice().sort((a, b) => new Date(b.e.at) - new Date(a.e.at)).map(({ e, j }) => {
    const dirTxt = e.dir === 'out' ? L('odoslané', 'enviado') : e.dir === 'in' ? L('prijaté', 'recibido') : '';
    const arrow = e.dir === 'out' ? '↗' : e.dir === 'in' ? '↙' : '•';
    const body = e.ch === 'status' ? (ST[e.st] || '') + (e.auto ? L(' (automaticky)', ' (automático)') : '') : e.ch === 'call' && !e.text ? L('Hovor zo appky', 'Llamada desde la app') : e.text;
    return `<div class="log-item ${e.dir}"><div class="log-head"><span><span aria-hidden="true">${arrow}</span> <strong>${esc(chLabel(e.ch))}</strong>${dirTxt ? ' ' + dirTxt : ''}${withJob ? ` · <a href="#ficha/${j.id}">${esc(withJob(j))}</a>` : ''}</span><span class="muted">${esc(fmtWhen(e.at))}<button class="x small-x" data-dellog="${j.id}:${e.id}" aria-label="${L('Zmazať záznam', 'Borrar entrada')}">×</button></span></div>${body ? `<div class="log-text" lang="es">${esc(body)}</div>` : ''}</div>`;
  }).join('')}</div>`;
}

/* ---------- Mensajes preparados (en español, para el cliente) ---------- */
const firstName = (j) => { const n = String(j.name || '').replace(/\(.*?\)/g, '').trim().split(/\s+/)[0]; return n ? ' ' + n : ''; };
const dateEs = (s) => { const d = parseISO(s); return TXT.es.DAYS[d.getDay()] + ' ' + d.getDate() + ' de ' + TXT.es.MES[d.getMonth()]; };
const TEMPLATES = [
  ['data', ['Poprosiť o údaje', 'Pedir los datos'], (j, p) => p.waReply],
  ['photos', ['Poprosiť o fotky', 'Pedir fotos'], (j) => `Hola${firstName(j)}, ¿me puedes mandar un par de fotos de lo que hay que hacer? Así llevo el material adecuado y te puedo dar precio antes. ¡Gracias!`],
  ['confirm', ['Potvrdiť termín', 'Confirmar cita'], (j, p) => `Hola${firstName(j)}, te confirmo la cita el ${j.date ? dateEs(j.date) : '[día]'}${j.h ? ' a las ' + j.h : ''}${j.addr ? ' en ' + j.addr : ''}. Si necesitas cambiarla, avísame. Un saludo, ${p.owner || p.biz}.`],
  ['reminder', ['Pripomenúť deň vopred', 'Recordatorio (el día antes)'], (j) => `Hola${firstName(j)}, te recuerdo que mañana${j.date ? ', ' + dateEs(j.date) + ',' : ''} paso por tu casa${j.h ? ' a las ' + j.h : ''}. ¡Hasta mañana!`],
  ['onway', ['Som na ceste', 'Voy de camino'], (j) => `Hola${firstName(j)}, voy de camino. Llego en unos 20 minutos.`],
  ['late', ['Meškám', 'Llego un poco tarde'], (j) => `Hola${firstName(j)}, perdona, voy con un poco de retraso. Llego en unos 15 minutos.`],
  ['followup', ['Pripomenúť ponuku', 'Seguimiento del presupuesto'], (j, p) => {
    const promo = p.promoOn && promoOn(j) && todayISO() <= p.promoBookBy ? ` Recuerda que si lo reservas antes del ${fmtDate(iso(addDays(parseISO(p.promoBookBy), 1)))} tienes un ${p.promoPct} % de descuento.` : '';
    return `Hola${firstName(j)}, ¿pudiste ver el presupuesto${j.quoteNo ? ' nº ' + j.quoteNo : ''}? Si tienes cualquier duda, dime.${promo}`;
  }],
  ['done', ['Hotovo, platba', 'Trabajo terminado y cobro'], (j, p) => `Hola${firstName(j)}, el trabajo está terminado. El total es ${eur(sums(j).total)}${p.payment ? '. Puedes pagar por ' + p.payment : ''}. ¡Muchas gracias por confiar en ${p.biz}!`],
  ['thanks', ['Poďakovať za platbu', 'Gracias por el pago'], (j) => `Hola${firstName(j)}, recibido el pago. ¡Muchas gracias! Para cualquier otra cosa en casa, aquí me tienes.`]
];

/* ---------- Clientes (se forman solos a partir de los pedidos) ---------- */
const clientKey = (j) => {
  const d = digits(j.phone).slice(-9);
  if (d.length === 9) return 'p' + d;
  const n = String(j.name || '').toLowerCase().replace(/\(.*?\)/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return n ? 'n' + n : '';
};
function clientsList() {
  const m = new Map();
  for (const j of S.jobs) {
    const k = clientKey(j); if (!k) continue;
    if (!m.has(k)) m.set(k, { key: k, jobs: [] });
    m.get(k).jobs.push(j);
  }
  return [...m.values()].map((c) => {
    c.jobs.sort((a, b) => (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || ''));
    const pick = (f) => (c.jobs.find((j) => String(j[f] || '').trim()) || {})[f] || '';
    Object.assign(c, { name: pick('name'), phone: pick('phone'), email: pick('email'), zone: pick('zone'), addr: pick('addr') });
    c.paid = c.jobs.filter((j) => j.st === 6).reduce((a, j) => a + sums(j).total, 0);
    c.due = c.jobs.filter((j) => j.st === 5).reduce((a, j) => a + sums(j).total, 0);
    c.last = c.jobs.map((j) => [j.date || '', j.createdAt || '', ...ensureLog(j).map((e) => String(e.at).slice(0, 10))]).flat().sort().pop() || '';
    return c;
  });
}
const clientByKey = (k) => clientsList().find((c) => c.key === k);
const nJobs = (n) => L(n + (n === 1 ? ' zákazka' : n < 5 ? ' zákazky' : ' zákaziek'), n + (n === 1 ? ' pedido' : ' pedidos'));

const listSwitch = (cur) => `<div class="grid2"><button class="seg" data-go="trabajos" aria-pressed="${cur === 'trabajos'}">${L('Zákazky', 'Pedidos')}</button><button class="seg" data-go="clientes" aria-pressed="${cur === 'clientes'}">${L('Zákazníci', 'Clientes')}</button></div>`;

const SCREENS = {
  conectar(id) {
    if (id === 'ok' && syncConf()) {
      setHead(L('Pripojené', 'Conectado'), '', false);
      const inst = !standalone();
      return `<section class="stack">
        <p class="found" style="font-size:17px">✓ ${L('Toto zariadenie je pripojené. Údaje sa synchronizujú samé.', 'Este aparato ya está conectado. Los datos se sincronizan solos.')}</p>
        <p class="help">${esc(syncStatusText())}</p>
        ${inst ? `<div class="ask"><strong>${L('Používaš nainštalovanú appku (ikona v Docku alebo na ploche iPhonu)?', '¿Usas la app instalada (el icono del Dock en el Mac o de la pantalla de inicio del iPhone)?')}</strong>
          <span>${L('Tá si ukladá údaje zvlášť, treba ju pripojiť aj tak:', 'Esa guarda sus datos aparte. Conéctala así:')}</span>
          <ol style="margin:0;padding-left:22px;line-height:1.6"><li>${L('Stlač Kopírovať odkaz.', 'Pulsa «Copiar enlace».')}</li><li>${L('Otvor appku Mi Vecino.', 'Abre la app Mi Vecino.')}</li><li>${L('V Dnes stlač Pripojiť.', 'En «Hoy», pulsa «Conectar».')}</li></ol>
          <button class="btn orange" data-act="copyMyLink">${L('Kopírovať odkaz', 'Copiar enlace')}</button></div>` : ''}
        <button class="btn ${inst ? 'ghost' : ''}" data-go="hoy">${L('Ísť na Dnes', 'Ir a Hoy')}</button>
      </section>`;
    }
    setHead(L('Odkaz na pripojenie', 'Enlace de conexión'), L('Pre ďalšie zariadenia', 'Para conectar otros aparatos'), true);
    const bad = id === 'mal' ? `<p class="found" style="background:var(--orange-2);color:#7a3005">${L('Odkaz nie je úplný. Požiadaj o nový.', 'El enlace no está completo. Pide uno nuevo.')}</p>` : '';
    if (syncConf()) return `<section class="stack">${bad}<p class="help">${L('Pošli tento odkaz na každé zariadenie (WhatsApp, e-mail). Kto ho otvorí, pripojí appku k tým istým údajom. Nikomu inému ho neposielaj.', 'Manda este enlace a cada aparato (por WhatsApp o correo). Al abrirlo, la app queda conectada a los mismos datos. No se lo mandes a nadie más.')}</p><button class="btn orange" data-act="shareLink">${L('Poslať odkaz', 'Enviar enlace')}</button></section>`;
    return `<section class="stack">${bad}
      <p class="help">${L('Vlož kód schránky (z Google Apps Script) a appka vytvorí odkaz. Tu sa nič neuloží.', 'Pega el código del buzón (el de Google Apps Script) y la app crea el enlace. Aquí no se guarda nada.')}</p>
      <label class="f"><span>${L('Kód schránky', 'Código del buzón')}</span><input class="in" id="genCode" type="text" autocomplete="off" placeholder="https://script.google.com/macros/s/…/exec?k=…"></label>
      <button class="btn" data-act="genLink">${L('Vytvoriť odkaz', 'Crear enlace')}</button>
      <div id="genOut" class="stack" hidden><label class="f"><span>${L('Odkaz', 'Enlace')}</span><input class="in" id="genLink" type="text" readonly></label><button class="btn orange" data-act="copyGen">${L('Kopírovať alebo poslať', 'Copiar o enviar')}</button></div>
    </section>`;
  },
  clientes() {
    const all = clientsList();
    setHead(L('Zákazníci', 'Clientes'), L('Spolu: ' + all.length, all.length + ' clientes'), false);
    const q = S.search.trim().toLowerCase();
    const list = all.filter((c) => !q || [c.name, c.phone, c.zone, c.addr, c.email].join(' ').toLowerCase().includes(q)).sort((a, b) => b.last.localeCompare(a.last));
    return `${listSwitch('clientes')}
      <input class="in" type="search" id="search" placeholder="${L('Hľadať meno, telefón, obec…', 'Buscar por nombre, teléfono, zona…')}" value="${esc(S.search)}" aria-label="${L('Hľadať', 'Buscar')}">
      <div>${list.length ? list.map((c) => `<button class="list-item" data-go="cliente/${c.key}"><span class="l"><span class="t">${esc(c.name || c.phone || L('Bez mena', 'Sin nombre'))}</span><span class="muted" style="font-size:15px">${esc([c.zone, c.phone].filter(Boolean).join(' · '))}</span><span class="muted small">${esc(nJobs(c.jobs.length))}${c.last ? ' · ' + L('naposledy ', 'último ') + esc(skDate(c.last)) : ''}</span></span><span class="amount">${c.due ? eur(c.due) : ''}</span></button>`).join('') : `<p class="muted">${L('Zatiaľ žiadni zákazníci. Vytvoria sa sami z objednávok.', 'Aún no hay clientes. Se crean solos con cada pedido.')}</p>`}</div>`;
  },

  cliente(key) {
    const c = clientByKey(key);
    if (!c) { setHead(L('Zákazník sa nenašiel', 'Cliente no encontrado'), '', true); return ''; }
    setHead(c.name || c.phone || L('Zákazník', 'Cliente'), [c.zone, nJobs(c.jobs.length)].filter(Boolean).join(' · '), true);
    const logs = c.jobs.flatMap((j) => ensureLog(j).map((e) => ({ e, j })));
    return `<div class="grid3">
        <button class="btn ghost" data-act="clientCall" ${c.phone ? '' : 'disabled'}>${L('Volať', 'Llamar')}</button>
        <button class="btn ghost" data-act="clientWa" ${c.phone ? '' : 'disabled'}>WhatsApp</button>
        <button class="btn" data-act="clientNew">${L('Nová zákazka', 'Nuevo pedido')}</button>
      </div>
      <div class="stack small">
        ${c.phone ? `<div><span class="muted">${L('Telefón', 'Teléfono')}:</span> <strong>${esc(c.phone)}</strong></div>` : ''}
        ${c.email ? `<div><span class="muted">${L('E-mail', 'Correo')}:</span> ${esc(c.email)}</div>` : ''}
        ${c.addr || c.zone ? `<div><span class="muted">${L('Adresa', 'Dirección')}:</span> ${esc([c.addr, c.zone].filter(Boolean).join(', '))}</div>` : ''}
      </div>
      <div class="stats"><div><span class="n">${c.jobs.length}</span><span>${L('zákazky', 'pedidos')}</span></div><div><span class="n">${eur(c.paid)}</span><span>${L('zaplatené', 'cobrado')}</span></div><div><span class="n" style="color:${c.due ? '#a3400c' : 'inherit'}">${eur(c.due)}</span><span>${L('nezaplatené', 'por cobrar')}</span></div></div>
      <section><h2>${L('Zákazky', 'Pedidos')}</h2>${c.jobs.map(rowHTML).join('')}</section>
      <section class="stack"><h2>${L('Všetky správy', 'Todos los mensajes')}</h2>${logHTML(logs, (j) => { const x = LANG === 'es' ? j.title : kindLabel(j.kind); return x.length > 40 ? x.slice(0, 38).trim() + '…' : x; })}</section>
      <p class="help">${L('Údaje zákazníka sa menia v karte zákazky.', 'Los datos del cliente se cambian en la ficha de cada pedido.')}</p>`;
  },

  hoy() {
    const td = todayISO();
    const today = S.jobs.filter((j) => j.date === td && j.st < 7).sort(byWhen);
    const tom = iso(addDays(new Date(), 1));
    const tomorrow = S.jobs.filter((j) => j.date === tom && j.st < 7).sort(byWhen);
    const n = today.length;
    setHead(cap(longDate(td)), n
      ? L('Dnes: ' + n + (n === 1 ? ' zákazka' : n < 5 ? ' zákazky' : ' zákaziek'), n + (n === 1 ? ' trabajo hoy' : ' trabajos hoy'))
      : L('Dnes nemáš žiadnu zákazku', 'Hoy no hay trabajos'), false);
    dailyStatuses();
    const ask = askDone();
    const pend = S.jobs.filter((j) => j.st === 0 || j.st === 1 || j.st === 5).sort(byWhen);
    const miss = missingSettings();
    const days = S.settings.lastBackup ? Math.floor((Date.now() - new Date(S.settings.lastBackup).getTime()) / 86400000) : null;
    let out = '';
    if (ask.length) out += `<section class="stack"><h2>${L('Je to hotové?', '¿Está terminado?')}</h2>${ask.map((j) => `<div class="ask"><button class="link-btn" style="padding:0;text-align:left;min-height:0" data-open="${j.id}"><strong>${esc(LANG === 'es' ? j.title : kindLabel(j.kind))}</strong><br><span class="muted small">${esc(placeText(j))} · ${esc(whenText(j))}</span></button><div class="grid2"><button class="btn orange" data-done="${j.id}">${L('Áno, na zaplatenie', 'Sí, por cobrar')}</button><button class="btn ghost" data-notyet="${j.id}">${L('Ešte nie', 'Todavía no')}</button></div></div>`).join('')}</section>`;
    if (miss.length) out += `<div class="banner warn"><span>${L('Na cenové ponuky chýbajú údaje', 'Faltan datos del negocio para los presupuestos')}: ${esc(miss.join(', '))}.</span><button class="link-btn" data-go="ajustes">${L('Doplniť', 'Rellenar')}</button></div>`;
    if (!S.jobs.length) {
      out += `<div class="empty"><p>${L('Zatiaľ nemáš uložené žiadne zákazky.', 'Aún no hay trabajos guardados.')}</p><p class="small">${L('Keď ti príde objednávka cez WhatsApp, skopíruj správu a stlač <strong>Nová</strong>.', 'Cuando te llegue un pedido por WhatsApp, cópialo y pulsa <strong>Nuevo</strong>.')}</p><button class="btn orange" data-go="nuevo">${L('Nová zákazka', 'Nuevo trabajo')}</button></div>`;
    }
    if (today.length) out += `<div class="stack">${today.map(cardHTML).join('')}</div>`;
    if (tomorrow.length) out += `<section><h2>${L('Zajtra', 'Mañana')}</h2>${tomorrow.map(rowHTML).join('')}</section>`;
    if (pend.length) {
      out += `<section><h2>${L('Treba vybaviť', 'Pendiente')}</h2>${pend.map((j) => `<button class="list-item" data-open="${j.id}"><span class="l"><span class="t" style="font-size:16px">${j.st === 5 ? L('Vybrať peniaze', 'Cobrar') : j.st === 0 ? L('Odpovedať', 'Contestar') : L('Obhliadka a ponuka', 'Visitar y presupuestar')}</span><span class="muted small">${esc(placeText(j))} · ${esc(kindLabel(j.kind))}</span></span><span class="amount">${j.st === 5 ? eur(sums(j).total) : ''}</span></button>`).join('')}</section>`;
    }
    const bkTxt = days === null ? L('Ešte si nespravil žiadnu zálohu.', 'Aún no has hecho ninguna copia de seguridad.')
      : days === 0 ? L('Záloha spravená dnes.', 'Copia de seguridad hecha hoy.')
      : L('Posledná záloha pred ' + days + (days === 1 ? ' dňom.' : ' dňami.'), 'Última copia hace ' + days + (days === 1 ? ' día.' : ' días.'));
    if (!syncConf()) out += `<div class="banner"><span>${L('Máš odkaz na pripojenie? Skopíruj ho a stlač tu.', '¿Te han pasado un enlace de conexión? Cópialo y pulsa aquí.')}</span><button class="link-btn" data-act="pasteLink">${L('Pripojiť', 'Conectar')}</button></div>`;
    out += `<div class="banner ${S.jobs.length && !syncConf() && (days === null || days > 7) ? 'warn' : ''}"><span>${syncConf() ? L('Uložené v mobile aj v Google, funguje aj bez signálu.', 'Guardado en el móvil y en Google, funciona sin cobertura.') + ' ' + esc(syncStatusText()) : L('Všetko sa ukladá v tomto mobile a funguje aj bez signálu.', 'Todo se guarda en este móvil y funciona sin cobertura.') + ' ' + bkTxt}</span><button class="link-btn" data-act="backup">${L('Zálohovať', 'Hacer copia')}</button></div>`;
    return out;
  },

  trabajos() {
    const open = S.jobs.filter((j) => j.st < 6).length;
    setHead(L('Zákazky', 'Trabajos'), L('Otvorené: ' + open, open + ' abiertos'), false);
    const groups = [(j) => j.st < 6, (j) => j.st >= 2 && j.st <= 5, (j) => j.st >= 6];
    const q = S.search.trim().toLowerCase();
    const list = S.jobs.filter(groups[S.filter]).filter((j) => !q || [j.name, j.zone, j.title, kindLabel(j.kind), j.phone, j.addr, j.notes].join(' ').toLowerCase().includes(q)).sort(byWhen);
    return `${listSwitch('trabajos')}
      <input class="in" type="search" id="search" placeholder="${L('Hľadať meno, obec, prácu…', 'Buscar por nombre, zona, trabajo…')}" value="${esc(S.search)}" aria-label="${L('Hľadať', 'Buscar')}">
      <div class="grid3">${[L('Otvorené', 'Abiertos'), L('Na uzavretie', 'Por cerrar'), L('Hotové', 'Terminados')].map((l, i) => `<button class="seg" data-filter="${i}" aria-pressed="${S.filter === i}">${l}</button>`).join('')}</div>
      <div id="joblist">${list.length ? list.map(rowHTML).join('') : `<p class="muted">${L('V tejto skupine nie sú žiadne zákazky.', 'No hay trabajos en este grupo.')}</p>`}</div>`;
  },

  agenda() {
    const now = new Date();
    const monday = addDays(now, -((now.getDay() + 6) % 7) + S.weekOffset * 7);
    const days = [...Array(7)].map((_, i) => iso(addDays(monday, i)));
    const a = parseISO(days[0]), b = parseISO(days[6]);
    const lbl = L(a.getDate() + '. ' + MES[a.getMonth()] + ' – ' + b.getDate() + '. ' + MES[b.getMonth()],
      'Del ' + a.getDate() + ' de ' + MES[a.getMonth()] + ' al ' + b.getDate() + ' de ' + MES[b.getMonth()]);
    setHead(L('Kalendár', 'Agenda'), lbl, false);
    const td = todayISO();
    const noDate = S.jobs.filter((j) => !j.date && j.st < 6);
    return `<div class="grid3"><button class="seg" data-week="-1">${L('Predošlý', 'Anterior')}</button><button class="seg" data-week="0" aria-pressed="${S.weekOffset === 0}">${L('Tento týždeň', 'Esta semana')}</button><button class="seg" data-week="1">${L('Ďalší', 'Siguiente')}</button></div>
      <div>${days.map((d) => {
        const js = S.jobs.filter((j) => j.date === d && j.st < 7).sort(byWhen);
        const dd = parseISO(d);
        return `<div class="day"><div class="dl" style="color:${d === td ? '#c2490a' : '#14262a'}"><div class="small" style="font-weight:600">${DAYS_SHORT[dd.getDay()]}</div><div class="n">${dd.getDate()}</div></div><div class="dj">${js.length ? js.map((j) => `<button class="chip" data-open="${j.id}" style="background:${COL[j.st][0]};color:${COL[j.st][1]}"><strong>${esc(j.h || '--:--')}</strong> ${esc(LANG === 'es' ? j.title : kindLabel(j.kind))}<br>${esc(placeText(j))}</button>`).join('') : `<span class="muted" style="padding-top:10px">${L('Voľno', 'Libre')}</span>`}</div></div>`;
      }).join('')}</div>
      ${noDate.length ? `<section><h2>${L('Bez dátumu', 'Sin fecha')}</h2>${noDate.map(rowHTML).join('')}</section>` : ''}`;
  },

  nuevo() {
    setHead(L('Nová zákazka', 'Nuevo trabajo'), L('Vlož správu a appka vytiahne údaje', 'Pega el mensaje y la app saca los datos'), false);
    const d = S.draft;
    let out = `<div class="stack">
      <label class="f" for="paste">${L('Správa od zákazníka (WhatsApp, e-mail…)', 'Mensaje del cliente (WhatsApp, correo…)')}</label>
      <textarea id="paste" class="in paste" placeholder="${L('Vo WhatsAppe podrž správu, daj Kopírovať a vlož ju sem.', 'Mantén pulsado el mensaje en WhatsApp, Copiar, y pégalo aquí.')}">${esc(S.pasteText)}</textarea>
      <div class="grid2"><button class="btn ghost" data-act="paste">${L('Vložiť', 'Pegar')}</button><button class="btn" data-act="parse">${L('Vyplniť kartu', 'Rellenar la ficha')}</button></div>
      <button class="link-btn" style="align-self:flex-start;padding:0" data-act="manual">${L('Alebo vyplniť ručne, bez správy', 'O rellenar a mano, sin mensaje')}</button>
    </div>`;
    if (d) {
      out += `<div class="stack">
        ${d.found && d.found.length ? `<div class="found">${L('Našiel som', 'He encontrado')}: ${esc(d.found.map(foundLabel).join(', '))}. ${L('Skontroluj a oprav, čo treba.', 'Revisa y corrige lo que haga falta.')}</div>` : d.msg ? `<div class="found">${L('Nenašiel som jasné údaje. Doplň ich ručne.', 'No he encontrado datos claros. Rellena a mano lo que falte.')}</div>` : ''}
        ${knownClientHTML(d)}
        ${draftField('name', L('Zákazník', 'Cliente'), d.name)}
        ${draftField('phone', L('Telefón', 'Teléfono'), d.phone, 'tel')}
        ${draftField('zone', L('Obec', 'Zona'), d.zone, 'text', 'zones')}
        ${draftField('addr', L('Adresa', 'Dirección'), d.addr)}
        <label class="f inline">${L('Druh', 'Tipo')}<select class="in" data-draft="kind">${kindOptions(d.kind)}</select></label>
        ${draftField('title', L('Práca', 'Trabajo'), d.title)}
        ${LANG === 'sk' ? '<p class="help" style="margin-top:-6px">"Práca" je po španielsky, lebo sa ukáže zákazníkovi v ponuke.</p>' : ''}
        ${draftField('date', L('Deň', 'Día'), d.date, 'date')}
        ${draftField('avail', L('Môže', 'Le viene'), d.avail)}
        <datalist id="zones">${zonesList().map((z) => `<option value="${esc(z)}">`).join('')}</datalist>
        <button class="btn orange" data-act="saveDraft">${L('Uložiť zákazku', 'Guardar trabajo')}</button>
      </div>`;
    }
    out += `<details><summary>${L('Rýchla odpoveď pre WhatsApp', 'Respuesta rápida para WhatsApp')}</summary><p class="help" style="margin:8px 0">${L('Aby ti zákazníci poslali údaje v poriadku. Je po španielsky, pre zákazníkov. Skopíruj ju a ulož vo WhatsApp Business: Nástroje pre firmy, Rýchle odpovede.', 'Para que los clientes te manden los datos en orden. Cópiala y guárdala en WhatsApp Business, en Herramientas para la empresa, Respuestas rápidas.')}</p><p class="msg-orig" style="color:var(--ink)" lang="es">${esc(S.settings.waReply)}</p><button class="btn ghost" style="margin-top:10px" data-act="copyReply">${L('Kopírovať odpoveď', 'Copiar respuesta')}</button></details>`;
    return out;
  },

  ficha(id) {
    const j = jobById(id);
    if (!j) { setHead(L('Zákazka sa nenašla', 'Trabajo no encontrado'), '', true); return `<p class="muted">${L('Táto zákazka už neexistuje.', 'Este trabajo ya no existe.')}</p>`; }
    setHead(fichaTitle(j), placeText(j), true);
    const tt = sums(j);
    return `<div class="grid3">
        <button class="btn ghost" data-act="call" ${j.phone ? '' : 'disabled'}>${L('Volať', 'Llamar')}</button>
        <button class="btn ghost" data-act="wa" ${j.phone ? '' : 'disabled'}>WhatsApp</button>
        <button class="btn ghost" data-act="maps" ${j.addr || j.zone ? '' : 'disabled'}>${L('Navigovať', 'Cómo llegar')}</button>
      </div>
      <div class="stack">
        <label class="f inline">${L('Stav', 'Estado')}<select class="in" data-job="st" style="font-weight:600">${ST.map((s, i) => `<option value="${i}" ${i === j.st ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label class="f inline">${L('Deň', 'Día')}<input class="in" type="date" data-job="date" value="${esc(j.date)}"></label>
        <label class="f inline">${L('Čas', 'Hora')}<input class="in" type="time" data-job="h" value="${esc(j.h)}"></label>
      </div>
      <div class="stack">
        ${jobField(j, 'name', L('Zákazník', 'Cliente'))}
        ${jobField(j, 'phone', L('Telefón', 'Teléfono'), 'tel')}
        ${jobField(j, 'email', L('E-mail', 'Correo'), 'email')}
        ${jobField(j, 'zone', L('Obec', 'Zona'), 'text', 'zones')}
        ${jobField(j, 'addr', L('Adresa', 'Dirección'))}
        ${clientLinkHTML(j)}
        <label class="f inline">${L('Druh', 'Tipo')}<select class="in" data-job="kind">${kindOptions(j.kind)}</select></label>
        ${jobField(j, 'title', L('Práca (ES)', 'Trabajo'))}
        <datalist id="zones">${zonesList().map((z) => `<option value="${esc(z)}">`).join('')}</datalist>
      </div>
      <label class="f">${L('Poznámky', 'Notas')}<textarea class="in" data-job="notes" rows="3">${esc(j.notes)}</textarea></label>
      ${messagesHTML(j)}
      <div class="stack">
        <h2>${L('Fotky', 'Fotos')}</h2>
        <div class="photos" id="photos">${j.photos.map((p) => `<figure data-photo="${p}"><img alt="${L('Fotka zákazky', 'Foto del trabajo')}"><button class="del" data-delphoto="${p}" aria-label="${L('Zmazať fotku', 'Borrar foto')}">×</button></figure>`).join('')}</div>
        <label class="btn dashed" style="display:flex;align-items:center;justify-content:center">${L('Pridať fotku', 'Añadir foto')}<input type="file" accept="image/*" id="photoInput" hidden multiple></label>
      </div>
      <button class="btn orange big" data-go="presupuesto/${j.id}"><span>${L('Cenová ponuka', 'Presupuesto')}${j.quoteNo ? L(' č. ', ' nº ') + esc(j.quoteNo) : ''}</span><span>${eur(tt.total)}</span></button>
      <p class="small muted">${L('Objednané', 'Reservado el')} <input type="date" data-job="bookedOn" value="${esc(j.bookedOn || j.createdAt)}" aria-label="${L('Dátum objednávky', 'Fecha de reserva')}" style="border:0;border-bottom:1px solid var(--line);font-size:14px;color:var(--muted);background:transparent">. ${L('Podľa toho sa určí, či platí akcia.', 'Sirve para saber si entra en la promoción.')}</p>
      <button class="btn danger" data-act="delete">${L('Zmazať túto zákazku', 'Borrar este trabajo')}</button>`;
  },

  presupuesto(id) {
    const j = jobById(id);
    if (!j) { setHead(L('Zákazka sa nenašla', 'Trabajo no encontrado'), '', true); return ''; }
    setHead(L('Cenová ponuka', 'Presupuesto') + (j.quoteNo ? L(' č. ', ' nº ') + j.quoteNo : ''), placeText(j), true);
    const p = S.settings;
    const miss = missingSettings();
    return `${miss.length ? `<div class="banner warn"><span>${L('V PDF bude chýbať', 'El PDF saldrá sin')}: ${esc(miss.join(', '))}.</span><button class="link-btn" data-go="ajustes">${L('Doplniť', 'Rellenar')}</button></div>` : ''}
      ${LANG === 'sk' ? '<p class="help">Ponuka pre zákazníka je po španielsky. Položky vyber zo zoznamu a text sa doplní sám.</p>' : ''}
      <div class="stack">
        <div class="line muted small" style="font-weight:600"><span>${L('Položka (ES)', 'Concepto')}</span><span style="text-align:right">${L('Suma bez DPH', 'Importe sin IVA')}</span><span></span></div>
        <div id="lines" class="stack">${j.lines.map((l, i) => lineHTML(l, i)).join('')}</div>
        <label class="f">${L('Pridať položku', 'Añadir línea')}<select class="in" id="addConcept"><option value="">${L('Vybrať…', 'Elegir…')}</option>${CONCEPTS.map((c, i) => `<option value="${i}">${esc(LANG === 'es' ? c[1] : c[0])}</option>`).join('')}<option value="free">${L('Iná (napíšem sám)', 'Otra (la escribo yo)')}</option></select></label>
        ${p.rate || p.travel ? `<p class="help">${L('Tvoje ceny', 'Tus tarifas')}: ${esc([p.rate && L('hodina ', 'hora ') + p.rate, p.travel && L('doprava ', 'desplazamiento ') + p.travel].filter(Boolean).join(', '))}</p>` : ''}
      </div>
      ${p.promoOn ? `<label class="promo"><input type="checkbox" id="promo" ${promoOn(j) ? 'checked' : ''}><span><strong>${LANG === 'es' ? esc(p.promoName) + ', ' + esc(p.promoPct) + ' %' : 'Zľava ' + esc(p.promoPct) + ' % (akcia)'}</strong><br><span class="small" id="promoWhy">${esc(promoReason(j))}${j.promo !== null && j.promo !== undefined ? L(' (zmenené ručne)', ' (cambiado a mano)') : ''}</span></span></label>` : ''}
      <div class="row"><span style="flex:1;font-weight:600">${L('DPH (IVA)', 'IVA')}</span>${[0, 10, 21].map((v) => `<button class="seg" style="width:72px" data-iva="${v}" aria-pressed="${num(j.iva) === v}">${v ? v + ' %' : L('Bez DPH', 'Sin IVA')}</button>`).join('')}</div>
      <p class="help" style="margin-top:-10px">${L('10 % sa zvyčajne používa pri opravách v bytoch súkromných osôb, ak materiál netvorí viac ako 40 % ceny. Over si to u účtovníka (gestor).', '10 % suele aplicarse a reparaciones en viviendas de particulares si el material no pasa del 40 % del total. Confírmalo con tu gestor.')}</p>
      <div class="totals" id="totals">${totalsHTML(j)}</div>
      <label class="f">${L('Poznámka v ponuke (po španielsky, nepovinné)', 'Notas en el presupuesto (opcional)')}<textarea class="in" data-job="quoteNotes" rows="2" lang="es" placeholder="${L('Napr.', 'Ej.')}: Incluye retirada de escombros.">${esc(j.quoteNotes)}</textarea></label>
      <button class="btn orange" style="min-height:54px" data-act="sharePdf">${L('Poslať PDF', 'Enviar PDF')}</button>
      <div class="grid2"><button class="btn ghost" data-act="downloadPdf">${L('Stiahnuť PDF', 'Descargar PDF')}</button><button class="btn ghost" data-act="waText">${L('Poslať ako text', 'Enviar como texto')}</button></div>
      <p class="help">${L('"Poslať PDF" otvorí menu Zdieľať: vyber WhatsApp a zákazníka. Ak to mobil nevie, PDF sa stiahne a priložíš ho sám.', '"Enviar PDF" abre el menú de compartir del móvil: elige WhatsApp y el cliente. Si tu móvil no lo permite, se descarga el PDF y lo adjuntas tú.')}</p>`;
  },

  ajustes() {
    setHead(L('Nastavenia', 'Ajustes'), L('Údaje firmy a záloha', 'Datos del negocio y copia de seguridad'), false);
    const p = S.settings;
    const ES = LANG === 'es' ? ' <span class="help">(lo ve el cliente)</span>' : ' <span class="help">(po španielsky, vidí zákazník)</span>';
    const TODO = L('DOPLNIŤ', 'POR RELLENAR');
    const ex = L('Napr.: ', 'Ej.: ');
    const f = (k, label, type = 'text', ph = '', req = false) => `<label class="f"><span>${label}${req && !String(p[k] || '').trim() ? `<span class="todo">${TODO}</span>` : ''}</span><input class="in" type="${type}" data-set="${k}" value="${esc(p[k])}" placeholder="${esc(ph)}"></label>`;
    const ta = (k, label, ph = '', help = '') => `<label class="f"><span>${label}</span><textarea class="in" data-set="${k}" rows="3" placeholder="${esc(ph)}">${esc(p[k])}</textarea>${help ? `<span class="help">${help}</span>` : ''}</label>`;
    return `<section class="stack"><h2>${L('Jazyk', 'Idioma')}</h2>
        <div class="grid2"><button class="seg" data-lang="sk" aria-pressed="${LANG === 'sk'}">Slovenčina</button><button class="seg" data-lang="es" aria-pressed="${LANG === 'es'}">Español</button></div>
        <p class="help">${L('Platí len pre tento mobil. Cenové ponuky sú vždy po španielsky.', 'Solo cambia este móvil. Los presupuestos salen siempre en español.')}</p>
      </section>
      <p class="help">${L('Údaje označené DOPLNIŤ sa tlačia na cenové ponuky. Kým sú prázdne, v PDF nebudú.', 'Lo marcado como POR RELLENAR sale en los presupuestos. Mientras esté vacío, el PDF sale sin ese dato.')}</p>
      <section class="stack"><h2>${L('Firma', 'Negocio')}</h2>
        ${f('biz', L('Obchodný názov', 'Nombre comercial'), 'text', 'Mi Vecino Perfecto')}
        ${f('owner', L('Meno a priezvisko', 'Nombre y apellidos'), 'text', 'Michal …')}
        ${f('nif', L('NIF / NIE (daňové číslo)', 'NIF / NIE'), 'text', ex + 'X1234567L', true)}
        ${f('phone', L('Telefón', 'Teléfono'), 'tel', ex + '600 000 000', true)}
        ${f('email', L('E-mail', 'Correo'), 'email', ex + L('meno@gmail.com', 'nombre@gmail.com'), true)}
        ${f('addr', L('Adresa (nepovinné)', 'Dirección fiscal (opcional)'), 'text', '')}
        ${f('web', L('Web alebo Instagram (nepovinné)', 'Web o Instagram (opcional)'), 'text', ex + '@mivecinoperfecto')}
      </section>
      <section class="stack"><h2>${L('Ceny a platby', 'Precios y cobro')}</h2>
        <label class="f">${L('Predvolená DPH (IVA)', 'IVA por defecto')}<select class="in" data-set="ivaDefault">${[21, 10, 0].map((v) => `<option value="${v}" ${num(p.ivaDefault) === v ? 'selected' : ''}>${v ? v + ' %' : L('Bez DPH', 'Sin IVA')}</option>`).join('')}</select></label>
        ${f('rate', L('Hodinová sadzba (pre teba)', 'Precio por hora (recordatorio)'), 'text', ex + '30 €/h')}
        ${f('travel', L('Doprava (pre teba)', 'Desplazamiento (recordatorio)'), 'text', ex + L('15 € mimo Pozuela', '15 € fuera de Pozuelo'))}
        ${f('payment', L('Spôsob platby', 'Forma de pago') + ES, 'text', 'Ej.: Bizum al 600 000 000, transferencia o efectivo', true)}
        ${f('deposit', L('Záloha od zákazníka, nepovinné', 'Señal (opcional)') + ES, 'text', 'Ej.: 30 % al aceptar')}
        ${f('validity', L('Platnosť ponuky (dni)', 'Días de validez del presupuesto'), 'number', '30')}
        ${ta('conditions', L('Podmienky na každej ponuke', 'Condiciones que siempre pones') + ES, 'Ej.: Cualquier trabajo no incluido se presupuestará aparte.')}
      </section>
      <section class="stack"><h2>${L('Akcia', 'Promoción')}</h2>
        <label class="row" style="gap:12px"><input type="checkbox" data-set="promoOn" ${p.promoOn ? 'checked' : ''} style="width:24px;height:24px;accent-color:#c2490a"><span>${L('Akcia zapnutá', 'Promoción activa')}</span></label>
        ${f('promoName', L('Názov akcie', 'Nombre') + ES, 'text')}
        ${f('promoPct', L('Zľava (%)', 'Descuento (%)'), 'number')}
        ${f('promoBookBy', L('Objednať najneskôr', 'Reservar como tarde el'), 'date')}
        <div class="grid2">${f('promoFrom', L('Práce od', 'Trabajos desde'), 'date')}${f('promoTo', L('do', 'hasta'), 'date')}</div>
      </section>
      <section class="stack"><h2>${L('Objednávky', 'Pedidos')}</h2>
        ${ta('zones', L('Obce, kde pracuješ', 'Zonas donde trabajas'), '', L('Jedna na riadok. Appka ich hľadá v správach.', 'Una por línea. La app las busca en los mensajes.'))}
        ${ta('waReply', L('Rýchla odpoveď pre WhatsApp', 'Respuesta rápida de WhatsApp') + ES)}
      </section>
      <section class="stack"><h2>${L('Synchronizácia a objednávky z webu', 'Sincronización y pedidos de la web')}</h2>
        <p class="help">${L('S týmto kódom sa údaje ukladajú aj v Google a vidíš to isté na všetkých zariadeniach (PC, iPhone…). Vlož ten istý kód do každého. Objednávky z webu sa objavia samy.', 'Con este código los datos se guardan también en Google y ves lo mismo en todos tus dispositivos (PC, iPhone…). Pega el mismo código en cada uno. Los pedidos de la web aparecen solos.')} <a href="pedido/" target="_blank">${L('Otvoriť formulár', 'Ver el formulario')}</a></p>
        <label class="f"><span>${L('Kód schránky', 'Código del buzón')}</span><input class="in" type="password" autocomplete="off" data-set="ordersUrl" value="${esc(p.ordersUrl)}" placeholder="https://script.google.com/macros/s/…?k=…"></label>
        <p class="help">${L('Dá ti ho Laura. Nikomu ho neposielaj.', 'Te lo da Laura. No lo compartas con nadie.')}${p.ordersChecked ? ' ' + L('Naposledy skontrolované', 'Última comprobación') + ': ' + esc(new Date(p.ordersChecked).toLocaleString(LANG === 'es' ? 'es-ES' : 'sk-SK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '.' : ''}</p>
        ${syncConf() ? `<p class="found">${esc(syncStatusText())}</p>` : ''}
        <button class="btn ghost" data-act="checkOrders">${L('Synchronizovať teraz', 'Sincronizar ahora')}</button>
        ${syncConf() ? `<button class="btn ghost" data-act="shareLink">${L('Poslať odkaz na pripojenie inému zariadeniu', 'Enviar enlace de conexión a otro aparato')}</button>` : `<button class="btn" data-act="pasteLink">${L('Vložiť odkaz na pripojenie', 'Pegar enlace de conexión')}</button>`}
      </section>
      <section class="stack"><h2>${L('Záloha', 'Copia de seguridad')}</h2>
        <p class="help">${L('Údaje sú len v tomto mobile. Ak sa mobil stratí alebo sa vymaže prehliadač, údaje zmiznú. Raz týždenne sprav zálohu a ulož ju na Google Drive, iCloud alebo si ju pošli e-mailom.', 'Los datos solo están en este móvil. Si se pierde o se borra el navegador, se pierden. Haz una copia cada semana y guárdala en Google Drive, iCloud o mándatela por correo.')}${syncConf() ? ' ' + L('So synchronizáciou sú údaje aj v Google; záloha je navyše.', 'Con la sincronización los datos ya están también en Google; la copia es un extra.') : ''}</p>
        <button class="btn" data-act="backup">${L('Zálohovať teraz', 'Hacer copia ahora')}</button>
        <label class="btn ghost" style="display:flex;align-items:center;justify-content:center">${L('Obnoviť zo zálohy', 'Recuperar una copia')}<input type="file" accept=".json,application/json" id="restoreInput" hidden></label>
      </section>
      <section class="stack"><h2>${L('Skúška', 'Pruebas')}</h2>
        <button class="btn ghost" data-act="demo">${L('Nahrať ukážkové zákazky', 'Cargar trabajos de ejemplo')}</button>
        <button class="btn danger" data-act="wipe">${L('Zmazať všetky údaje', 'Borrar todos los datos')}</button>
        <p class="help">${L('Verzia', 'Versión')} ${APP_VERSION}. ${L('Ukladanie', 'Guardado')}: ${DB.mode === 'idb' ? L('v mobile', 'en el móvil') : L('skúšobný režim (nemusí sa uložiť)', 'modo de prueba (puede no guardarse)')}.</p>
      </section>`;
  }
};

const fichaTitle = (j) => (LANG === 'es' ? j.title || 'Trabajo' : kindLabel(j.kind));
const kindOptions = (sel) => [...KINDS.map((k) => k[0]), 'Otro'].map((k) => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(kindLabel(k))}</option>`).join('');
const cardHTML = (j) => LANG === 'es'
  ? `<button class="card" data-open="${j.id}"><span class="hour">${esc(j.h || '--:--')}</span><span class="body"><span class="t">${esc(j.title)}</span><span class="muted" style="font-size:15px">${esc(placeText(j))}</span><span style="margin-top:4px">${statusBadge(j)}</span></span></button>`
  : `<button class="card" data-open="${j.id}"><span class="hour">${esc(j.h || '--:--')}</span><span class="body"><span class="t">${esc(kindLabel(j.kind))}</span><span class="muted" style="font-size:15px">${esc(placeText(j))}</span><span class="muted small" lang="es">${esc(j.title)}</span><span style="margin-top:4px">${statusBadge(j)}</span></span></button>`;
const rowHTML = (j) => LANG === 'es'
  ? `<button class="list-item" data-open="${j.id}"><span class="l"><span class="t">${esc(j.title)}</span><span class="muted" style="font-size:15px">${esc(placeText(j))}</span><span class="row small" style="gap:10px;margin-top:3px">${statusBadge(j)}<span class="muted">${esc(whenText(j))}</span></span></span></button>`
  : `<button class="list-item" data-open="${j.id}"><span class="l"><span class="t">${esc(kindLabel(j.kind))} · ${esc(j.name || 'Bez mena')}</span><span class="muted" style="font-size:15px">${esc(j.zone || '')}${j.zone ? ' · ' : ''}<span lang="es">${esc(j.title)}</span></span><span class="row small" style="gap:10px;margin-top:3px">${statusBadge(j)}<span class="muted">${esc(whenText(j))}</span></span></span></button>`;
const draftField = (k, label, v, type = 'text', list = '') => `<label class="f inline">${label}<input class="in" type="${type}" data-draft="${k}" value="${esc(v)}" ${list ? `list="${list}"` : ''}></label>`;
const jobField = (j, k, label, type = 'text', list = '') => `<label class="f inline">${label}<input class="in" type="${type}" data-job="${k}" value="${esc(j[k])}" ${list ? `list="${list}"` : ''}></label>`;
const lineHTML = (l, i) => { const sk = LANG === 'sk' ? conceptSK(l.t) : ''; return `<div class="line"><span style="display:flex;flex-direction:column;gap:2px"><input class="in" aria-label="${L('Položka po španielsky', 'Concepto')}" placeholder="${L('Concepto (ES)', 'Concepto')}" lang="es" data-line="${i}" data-k="t" value="${esc(l.t)}">${sk ? `<span class="help" style="padding-left:4px">${esc(sk)}</span>` : ''}</span><input class="in" aria-label="${L('Suma v eurách', 'Importe en euros')}" inputmode="decimal" placeholder="0,00" data-line="${i}" data-k="e" value="${esc(l.e)}" style="text-align:right;align-self:start"><button class="x" data-delline="${i}" aria-label="${L('Odstrániť položku', 'Quitar línea')}" style="align-self:start">×</button></div>`; };
function totalsHTML(j) {
  const s = sums(j);
  return `<div><span>${L('Práce spolu', 'Trabajos')}</span><span>${eur(s.sub)}</span></div>
    ${s.disc ? `<div class="disc"><span>${L('Zľava', 'Descuento')} ${s.pct} %</span><span>-${eur(s.disc)}</span></div>` : ''}
    <div><span>${L('DPH', 'IVA')} ${num(j.iva)} %</span><span>${eur(s.tax)}</span></div>
    <div class="grand"><span>${L('Spolu', 'Total')}</span><span>${eur(s.total)}</span></div>`;
}

/* Si el mensaje es de un cliente que ya existe, completa lo que falte con sus datos */
function fillFromClient(d) {
  const k = clientKey(d); const c = k && clientByKey(k);
  if (!c) return d;
  for (const f of ['zone', 'addr', 'email']) if (!d[f] && c[f]) d[f] = c[f];
  if (c.name && (!d.name || c.name.toLowerCase().startsWith(d.name.toLowerCase()))) d.name = c.name.replace(/\s*\(.*?\)\s*/g, ' ').trim() || c.name;
  return d;
}
const knownClientHTML = (d) => {
  const k = clientKey(d); const c = k && clientByKey(k);
  return c ? `<div class="found">${L('Známy zákazník', 'Cliente conocido')}: <strong>${esc(c.name || c.phone)}</strong>, ${esc(nJobs(c.jobs.length))} ${L('predtým', 'antes')}. <a href="#cliente/${c.key}">${L('Pozrieť', 'Ver ficha')}</a></div>` : '';
};
const clientLinkHTML = (j) => {
  const k = clientKey(j); const c = k && clientByKey(k);
  return c ? `<button class="link-btn" style="align-self:flex-start;padding:0" data-go="cliente/${c.key}">${L('Karta zákazníka', 'Ver ficha del cliente')} (${esc(nJobs(c.jobs.length))})</button>` : '';
};
function messagesHTML(j) {
  const draft = S.compose && S.compose.id === j.id ? S.compose.text : '';
  return `<section class="stack"><h2>${L('Správy zákazníkovi', 'Mensajes al cliente')}</h2>
      <label class="f">${L('Pripravená správa', 'Mensaje preparado')}<select class="in" id="tpl"><option value="">${L('Vybrať…', 'Elegir…')}</option>${TEMPLATES.map((x) => `<option value="${x[0]}">${esc(L(x[1][0], x[1][1]))}</option>`).join('')}</select></label>
      <textarea class="in" id="compose" rows="4" lang="es" placeholder="${L('Vyber správu alebo napíš vlastnú (po španielsky).', 'Elige un mensaje o escribe el tuyo.')}">${esc(draft)}</textarea>
      <div class="grid2"><button class="btn" data-act="sendWa" ${j.phone ? '' : 'disabled'}>${L('Poslať cez WhatsApp', 'Enviar por WhatsApp')}</button><button class="btn ghost" data-act="sendMail" ${j.email ? '' : 'disabled'}>${L('Poslať e-mailom', 'Enviar por correo')}</button></div>
      ${j.email ? '' : `<p class="help">${L('Na e-mail chýba adresa zákazníka. Doplň ju vyššie v poli E-mail.', 'Para enviar por correo falta el correo del cliente. Añádelo más arriba, en el campo «Correo».')}</p>`}
    </section>
    <section class="stack"><h2>${L('História', 'Historial')}</h2>
      <p class="help">${L('Čo pošleš z appky, uloží sa samo. Appka nevie čítať WhatsApp ani e-mail, takže odpoveď zákazníka sem vlož ručne.', 'Lo que envías desde la app se apunta solo. La app no puede leer tu WhatsApp ni tu correo: cuando el cliente conteste, copia su mensaje y pégalo aquí.')}</p>
      <textarea class="in" id="logIn" rows="2" lang="es" placeholder="${L('Vlož odpoveď zákazníka alebo poznámku', 'Pega la respuesta del cliente o apunta una nota')}">${esc(S.logDraft || '')}</textarea>
      <div class="row"><select class="in" id="logCh" style="flex:1"><option value="whatsapp">${L('WhatsApp prijatý', 'WhatsApp recibido')}</option><option value="email">${L('E-mail prijatý', 'Correo recibido')}</option><option value="call">${L('Hovor', 'Llamada')}</option><option value="note">${L('Poznámka', 'Nota')}</option></select><button class="btn" style="width:auto" data-act="addLog">${L('Uložiť', 'Guardar')}</button></div>
      ${logHTML(ensureLog(j).map((e) => ({ e, j })), null)}
    </section>`;
}

async function loadPhotos(id) {
  const j = jobById(id); if (!j) return;
  for (const p of j.photos) {
    let url = photoURLs.get(p);
    if (!url) { const b = await DB.getPhoto(p); if (!b) continue; url = URL.createObjectURL(b); photoURLs.set(p, url); }
    const img = document.querySelector(`[data-photo="${p}"] img`); if (img) img.src = url;
  }
}

/* ---------- Mensajes ---------- */
let toastTimer;
function toast(t, ms = 3500) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}
$('#toast').addEventListener('click', () => { $('#toast').hidden = true; });

/* ---------- Eventos ---------- */
$('#back').addEventListener('click', () => {
  const { screen, id } = route();
  if (history.length > 1 && sessionStorage.getItem('mvp:nav')) history.back();
  else go(screen === 'presupuesto' ? 'ficha/' + id : 'trabajos');
});
window.addEventListener('hashchange', () => { sessionStorage.setItem('mvp:nav', '1'); takeConnectLink(); render(); });

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-go],[data-open],[data-act],[data-lang],[data-dellog],[data-done],[data-notyet],[data-filter],[data-week],[data-iva],[data-delline],[data-delphoto]');
  if (!el) return;
  const { screen, id } = route();
  const j = id ? jobById(id) : null;
  if (el.dataset.go) return go(el.dataset.go);
  if (el.dataset.open) return go('ficha/' + el.dataset.open);
  if (el.dataset.done) { const jj = jobById(el.dataset.done); if (jj) setStatus(jj, 5); return render(); }
  if (el.dataset.notyet) { const jj = jobById(el.dataset.notyet); if (jj) { jj.askedOn = todayISO(); save(); } return render(); }
  if (el.dataset.dellog) {
    const [jid, eid] = el.dataset.dellog.split(':'); const jj = jobById(jid); if (!jj) return;
    if (!confirm(L('Zmazať tento záznam z histórie?', '¿Borrar esta entrada del historial?'))) return;
    jj.log = ensureLog(jj).filter((x) => x.id !== eid); save(); return render();
  }
  if (el.dataset.lang) { LANG = el.dataset.lang; try { localStorage.setItem('mvp:lang', LANG); } catch (e) { /* nada */ } applyLang(); S.draft = null; return render(); }
  if (el.dataset.filter) { S.filter = Number(el.dataset.filter); return render(); }
  if (el.dataset.week) { S.weekOffset = el.dataset.week === '0' ? 0 : S.weekOffset + Number(el.dataset.week); return render(); }
  if (el.dataset.iva && j) { j.iva = Number(el.dataset.iva); save(); return render(); }
  if (el.dataset.delline && j) { j.lines.splice(Number(el.dataset.delline), 1); save(); return render(); }
  if (el.dataset.delphoto && j) {
    if (!confirm(L('Zmazať túto fotku?', '¿Borrar esta foto?'))) return;
    const p = el.dataset.delphoto; j.photos = j.photos.filter((x) => x !== p); await DB.delPhoto(p); save(); return render();
  }
  const act = el.dataset.act;
  if (act) return ACTIONS[act] && ACTIONS[act](j, el);
});

document.addEventListener('input', (e) => {
  const el = e.target; const { id } = route(); const j = id ? jobById(id) : null;
  if (el.id === 'paste') { S.pasteText = el.value; return; }
  if (el.id === 'compose' && j) { S.compose = { id: j.id, text: el.value, tpl: S.compose && S.compose.id === j.id ? S.compose.tpl : '' }; return; }
  if (el.id === 'logIn') { S.logDraft = el.value; return; }
  if (el.id === 'search') { S.search = el.value; const scroll = el.selectionStart; render(); const s = $('#search'); s.focus(); s.setSelectionRange(scroll, scroll); return; }
  if (el.dataset.draft && S.draft) { S.draft[el.dataset.draft] = el.value; return; }
  if (el.dataset.job && j && el.tagName !== 'SELECT' && el.type !== 'date' && el.type !== 'time') {
    j[el.dataset.job] = el.value; save();
    if (['name', 'zone', 'title'].includes(el.dataset.job)) setHead(fichaTitle(j), placeText(j), true);
    return;
  }
  if (el.dataset.line !== undefined && j) {
    j.lines[Number(el.dataset.line)][el.dataset.k] = el.value; save();
    $('#totals').innerHTML = totalsHTML(j); return;
  }
  if (el.dataset.set === 'ordersUrl') { if (codeFromText(el.value) && commitCodeField(true)) { render(); toast(L('Pripojené. Synchronizujem…', 'Conectado. Sincronizando…')); } return; }
  if (el.dataset.set && el.dataset.set !== 'ordersUrl' && el.type !== 'checkbox' && el.tagName !== 'SELECT' && el.type !== 'date') {
    S.settings[el.dataset.set] = el.type === 'number' ? num(el.value) : el.value; save();
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target; const { screen, id } = route(); const j = id ? jobById(id) : null;
  if (el.dataset.job && j && (el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time')) {
    if (el.dataset.job === 'st') { setStatus(j, Number(el.value), false); render(); return; }
    j[el.dataset.job] = el.value;
    if (el.dataset.job === 'date' && el.value) { statusOnBooking(j); if (j.st === 3 && el.value <= todayISO()) setStatus(j, 4); }
    save(); render(); return;
  }
  if (el.dataset.draft && S.draft && el.tagName === 'SELECT') { S.draft[el.dataset.draft] = el.value; return; }
  if (el.id === 'promo' && j) {
    j.promo = el.checked === promoAuto(j) ? null : el.checked; save();
    $('#totals').innerHTML = totalsHTML(j);
    $('#promoWhy').textContent = promoReason(j) + (j.promo !== null ? L(' (zmenené ručne)', ' (cambiado a mano)') : '');
    return;
  }
  if (el.dataset.set) {
    const k = el.dataset.set;
    if (k === 'ordersUrl' && el.value.trim()) { if (el.value.trim() === String(S.settings.ordersUrl || '').trim()) return; if (commitCodeField()) { render(); toast(L('Pripojené. Synchronizujem…', 'Conectado. Sincronizando…')); } return; }
    S.settings[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' || el.type === 'number' ? num(el.value) : el.value;
    save();
    if (el.type === 'checkbox' || REQUIRED.some(([r]) => r === k)) render(); return;
  }
  if (el.id === 'tpl' && j) {
    const tp = TEMPLATES.find((x) => x[0] === el.value); if (!tp) return;
    const txt = tp[2](j, S.settings); S.compose = { id: j.id, text: txt, tpl: tp[0] }; $('#compose').value = txt; $('#compose').focus(); return;
  }
  if (el.id === 'addConcept' && j) {
    if (el.value === '') return;
    j.lines.push({ t: el.value === 'free' ? '' : CONCEPTS[Number(el.value)][1], e: '' }); save(); render();
    const ins = document.querySelectorAll(el.value === 'free' ? '[data-k="t"]' : '[data-k="e"]'); if (ins.length) ins[ins.length - 1].focus();
    return;
  }
  if (el.id === 'photoInput' && j) { await addPhotos(j, el.files); return; }
  if (el.id === 'restoreInput' && el.files[0]) { await restore(el.files[0]); el.value = ''; }
});

/* ---------- Acciones ---------- */
const ACTIONS = {
  async pasteLink() {
    const r = commitCodeField(); if (r === false) return;
    if (r) { S.connectedNow = S.settings.ordersUrl; go('conectar/ok'); render(); return; }
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch (e) { t = ''; }
    const c = codeFromText(t);
    if (c) { connectWith(c); S.connectedNow = c; go('conectar/ok'); render(); return; }
    go('ajustes'); render();
    const f = document.querySelector('[data-set="ordersUrl"]'); if (f) { f.type = 'text'; f.value = ''; f.focus(); f.scrollIntoView({ block: 'center' }); }
    toast(L('Podrž prst v políčku Kód schránky a vyber Vložiť.', 'Mantén pulsado el cuadro "Código del buzón" y elige Pegar.'), 6000);
  },
  async shareLink() {
    const c = syncConf() ? String(S.settings.ordersUrl).trim() : codeFromText(($('#genCode') || {}).value);
    if (!c) { toast(L('Najprv vlož kód schránky.', 'Primero pega el código del buzón.')); return; }
    await shareText(linkFor(c), L('Odkaz skopírovaný.', 'Enlace copiado.'));
  },
  async genLink() {
    const c = codeFromText(($('#genCode') || {}).value);
    if (!c) { toast(L('Tento kód nefunguje. Skontroluj ho.', 'Ese código no vale. Revísalo.')); return; }
    const out = $('#genOut'); out.hidden = false; $('#genLink').value = linkFor(c);
  },
  async copyGen() { const v = ($('#genLink') || {}).value; if (v) await shareText(v, L('Odkaz skopírovaný.', 'Enlace copiado.')); },
  async copyMyLink() { if (S.connectedNow) { try { await navigator.clipboard.writeText(linkFor(S.connectedNow)); toast(L('Skopírované. Teraz otvor appku.', 'Copiado. Ahora abre la app.'), 5000); } catch (e) { toast(L('Nepodarilo sa skopírovať.', 'No se ha podido copiar.')); } } },
  async paste() {
    try { const t = await navigator.clipboard.readText(); if (t) { S.pasteText = t; $('#paste').value = t; ACTIONS.parse(); } else toast(L('Nemáš nič skopírované.', 'No hay nada copiado.')); }
    catch (e) { toast(L('Podrž prst v políčku a vyber Vložiť.', 'Mantén pulsado el cuadro y elige Pegar.')); $('#paste').focus(); }
  },
  parse() {
    const t = ($('#paste') || {}).value || S.pasteText;
    if (!t.trim()) { toast(L('Najprv vlož správu od zákazníka.', 'Primero pega el mensaje del cliente.')); return; }
    S.pasteText = t; S.draft = fillFromClient(parseMsg(t)); render();
    const first = document.querySelector('[data-draft="name"]'); if (first) first.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  manual() { S.draft = { name: '', phone: '', zone: '', addr: '', kind: 'Otro', title: '', date: '', avail: '', found: [], msg: S.pasteText.trim() }; render(); },
  saveDraft() {
    const job = newJob(S.draft);
    S.jobs.push(job); S.draft = null; S.pasteText = ''; save();
    go('ficha/' + job.id); toast(L('Zákazka uložená. Keď budeš vedieť, doplň deň a čas.', 'Trabajo guardado. Ponle día y hora cuando lo sepas.'));
  },
  async copyReply() { try { await navigator.clipboard.writeText(S.settings.waReply); toast(L('Skopírované. Vlož to do WhatsApp Business.', 'Copiada. Pégala en WhatsApp Business.')); } catch (e) { toast(L('Nepodarilo sa skopírovať.', 'No se ha podido copiar.')); } },
  call(j) { logAdd(j, 'out', 'call', ''); location.href = 'tel:' + digits(j.phone); },
  sendWa(j) {
    const txt = (($('#compose') || {}).value || '').trim();
    if (!txt) { toast(L('Najprv napíš alebo vyber správu.', 'Primero escribe o elige un mensaje.')); return; }
    logAdd(j, 'out', 'whatsapp', txt); statusOnTemplate(j); S.compose = null;
    window.open(waURL(j.phone, txt), '_blank');
    render(); toast(L('Uložené do histórie. Odošli to vo WhatsAppe.', 'Apuntado en el historial. Termina de enviarlo en WhatsApp.'));
  },
  sendMail(j) {
    const txt = (($('#compose') || {}).value || '').trim();
    if (!txt) { toast(L('Najprv napíš alebo vyber správu.', 'Primero escribe o elige un mensaje.')); return; }
    logAdd(j, 'out', 'email', txt); statusOnTemplate(j); S.compose = null;
    location.href = 'mailto:' + encodeURIComponent(j.email) + '?subject=' + encodeURIComponent(S.settings.biz + (j.title ? ': ' + j.title : '')) + '&body=' + encodeURIComponent(txt);
    render();
  },
  addLog(j) {
    const el = $('#logIn'); const txt = (el.value || '').trim();
    const ch = $('#logCh').value;
    if (!txt && ch !== 'call') { toast(L('Najprv vlož správu.', 'Primero pega el mensaje.')); return; }
    logAdd(j, ch === 'note' ? 'note' : 'in', ch, txt); S.logDraft = ''; render();
    toast(L('Uložené do histórie.', 'Guardado en el historial.'));
  },
  clientCall() { const c = clientByKey(route().id); if (!c) return; const j = c.jobs[0]; logAdd(j, 'out', 'call', ''); location.href = 'tel:' + digits(c.phone); },
  clientWa() { const c = clientByKey(route().id); if (c) window.open(waURL(c.phone), '_blank'); },
  clientNew() {
    const c = clientByKey(route().id); if (!c) return;
    S.draft = { name: c.name, phone: c.phone, email: c.email, zone: c.zone, addr: c.addr, kind: 'Otro', title: '', date: '', avail: '', found: [], msg: '' };
    S.pasteText = ''; go('nuevo');
  },
  wa(j) { window.open(waURL(j.phone), '_blank'); },
  maps(j) { window.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([j.addr, j.zone].filter(Boolean).join(', ')), '_blank'); },
  delete(j) {
    if (!confirm(L('Zmazať zákazku (' + placeText(j) + ')? Nedá sa to vrátiť.', '¿Borrar el trabajo (' + placeText(j) + ')? No se puede deshacer.'))) return;
    j.photos.forEach((p) => DB.delPhoto(p));
    S.jobs = S.jobs.filter((x) => x.id !== j.id); save(); go('trabajos'); toast(L('Zákazka zmazaná.', 'Trabajo borrado.'));
  },
  addLine(j) { j.lines.push({ t: '', e: '' }); save(); render(); const ins = document.querySelectorAll('[data-k="t"]'); if (ins.length) ins[ins.length - 1].focus(); },
  async sharePdf(j) {
    const { blob, name } = await makePdf(j); if (!blob) return;
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name, text: 'Presupuesto de ' + S.settings.biz }); markSent(j); logPdf(j); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    download(blob, name); markSent(j); logPdf(j);
    toast(L('PDF stiahnuté. Otvor ho v Stiahnutých súboroch a pošli cez WhatsApp.', 'PDF descargado. Ábrelo desde Descargas y compártelo por WhatsApp.'), 6000);
  },
  async downloadPdf(j) { const { blob, name } = await makePdf(j); if (blob) { download(blob, name); toast(L('PDF stiahnuté.', 'PDF descargado.')); } },
  waText(j) {
    const t = sums(j); const p = S.settings;
    if (!j.quoteNo) assignQuoteNo(j);
    const lines = j.lines.filter((l) => l.t || num(l.e)).map((l) => '• ' + (l.t || 'Concepto') + ': ' + eur(num(l.e)));
    const txt = [`Hola${j.name ? ' ' + j.name.split(' ')[0] : ''}, te paso el presupuesto nº ${j.quoteNo} de ${p.biz}:`, '', j.title, ...lines, '',
      t.disc ? `${p.promoName} (${t.pct} %): -${eur(t.disc)}` : '', `IVA ${num(j.iva)} %: ${eur(t.tax)}`, `*Total: ${eur(t.total)}*`, '',
      p.payment ? 'Pago: ' + p.payment : '', `Válido ${num(p.validity) || 30} días.`, '', p.owner].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
    window.open(waURL(j.phone, txt), '_blank');
    markSent(j); logAdd(j, 'out', 'whatsapp', txt);
  },
  backup, demo,
  async checkOrders() {
    if (commitCodeField() === false) return;
    await fetchOrders(true); await doSync(true); render();
  },
  async wipe() {
    if (!confirm(L('Zmazať VŠETKY zákazky, fotky a nastavenia v tomto mobile? Najprv si sprav zálohu.', '¿Borrar TODOS los trabajos, fotos y ajustes de este móvil? Haz antes una copia.'))) return;
    if (!confirm(L('Naozaj? Nedá sa to vrátiť.', '¿Seguro? No se puede deshacer.'))) return;
    /* Solo borra este dispositivo: se olvida de la sincronización para no borrar nada en los demás */
    S.jobs = []; S.settings = { ...DEFAULT_SETTINGS }; SY.snap = {}; SY.st = newSyncState(); SY.snapSet = JSON.stringify(sharedSettings());
    await DB.clearPhotos(); await flush(); render(); toast(L('Údaje zmazané.', 'Datos borrados.'));
  }
};
function logPdf(j) { logAdd(j, 'out', 'pdf', 'Presupuesto nº ' + j.quoteNo + ': ' + eur(sums(j).total)); }
function markSent(j) { setStatus(j, 2); }
/* Estado según el mensaje preparado que se envía */
function statusOnTemplate(j) {
  const tpl = S.compose && S.compose.id === j.id ? S.compose.tpl : '';
  if (tpl === 'confirm') statusOnBooking(j);
  else if (tpl === 'done') setStatus(j, 5);
  else if (tpl === 'thanks') setStatus(j, 6);
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------- Fotos ---------- */
async function addPhotos(j, files) {
  for (const f of files) {
    try {
      const blob = await shrink(f, 1400, 0.8);
      const pid = uid(); await DB.setPhoto(pid, blob); j.photos.push(pid);
    } catch (e) { toast(L('Fotku sa nepodarilo uložiť.', 'No se ha podido guardar la foto.')); }
  }
  save(); render();
}
function shrink(file, max, q) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject()), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}

/* ---------- Copia de seguridad ---------- */
const blobToDataURL = (b) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
async function backup() {
  await flush();
  const photos = {};
  for (const [k, b] of await DB.allPhotos()) if (b) photos[k] = await blobToDataURL(b);
  S.settings.lastBackup = new Date().toISOString();
  const data = { app: 'mi-vecino-perfecto', version: 1, savedAt: S.settings.lastBackup, settings: S.settings, jobs: S.jobs, photos };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const name = 'zaloha-mi-vecino-' + todayISO() + '.json';
  const file = new File([blob], name, { type: 'application/json' });
  let shared = false;
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); shared = true; } catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!shared) download(blob, name);
  await flush(); render();
  toast(shared ? L('Záloha hotová. Ulož ju na Drive, iCloud alebo do e-mailu.', 'Copia hecha. Guárdala en Drive, iCloud o en tu correo.') : L('Záloha stiahnutá (' + name + '). Ulož ju na Drive alebo do e-mailu.', 'Copia descargada (' + name + '). Guárdala en Drive o en tu correo.'), 6000);
}
async function restore(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'mi-vecino-perfecto' || !Array.isArray(data.jobs)) throw new Error('formato');
    if (!confirm(L('Údaje v tomto mobile sa nahradia zálohou z ' + skDate(String(data.savedAt).slice(0, 10)) + ' (zákazky: ' + data.jobs.length + '). Pokračovať?', 'Esto sustituye los datos de este móvil por la copia del ' + skDate(String(data.savedAt).slice(0, 10)) + ' (' + data.jobs.length + ' trabajos). ¿Seguir?'))) return;
    await DB.clearPhotos();
    for (const [k, d] of Object.entries(data.photos || {})) { const b = await (await fetch(d)).blob(); await DB.setPhoto(k, b); }
    S.jobs = data.jobs; S.settings = { ...DEFAULT_SETTINGS, ...data.settings }; photoURLs.clear();
    await flush(); go('hoy'); render(); toast(L('Záloha obnovená. Zákazky: ' + data.jobs.length + '.', 'Copia recuperada: ' + data.jobs.length + ' trabajos.'));
  } catch (e) { toast(L('Tento súbor nie je platná záloha appky.', 'Ese archivo no es una copia válida de la app.')); }
}

/* ---------- Número de presupuesto ---------- */
function assignQuoteNo(j) {
  S.settings.quoteCounter = (num(S.settings.quoteCounter) || 0) + 1;
  j.quoteNo = new Date().getFullYear() + '-' + String(S.settings.quoteCounter).padStart(3, '0');
  j.quoteDate = todayISO(); save();
}

/* ---------- PDF ---------- */
async function makePdf(j) {
  if (!window.jspdf) { toast(L('Generátor PDF sa nenačítal. Zavri a znova otvor appku.', 'El generador de PDF no ha cargado. Cierra y abre la app.')); return {}; }
  if (!j.lines.some((l) => num(l.e))) { toast(L('Pred vytvorením PDF zadaj aspoň jednu sumu.', 'Pon al menos un importe antes de hacer el PDF.')); return {}; }
  if (!j.quoteNo) assignQuoteNo(j);
  await flush();
  const p = S.settings; const t = sums(j);
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 18; let y = 0;
  const TEAL = [15, 76, 85], OR = [194, 73, 10], INK = [20, 38, 42], MUT = [74, 92, 96];
  doc.setFillColor(...TEAL); doc.rect(0, 0, W, 38, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(p.biz || 'Mi Vecino Perfecto', M, 17);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  const contact = [p.owner, p.nif && 'NIF ' + p.nif].filter(Boolean).join(' · ');
  const contact2 = [p.phone, p.email, p.web].filter(Boolean).join(' · ');
  if (contact) doc.text(contact, M, 25); if (contact2) doc.text(contact2, M, 30.5); if (p.addr) doc.text(p.addr, M, 36);
  doc.setFillColor(...OR); doc.rect(0, 38, W, 2.2, 'F');
  y = 54;
  doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('PRESUPUESTO', M, y);
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUT);
  const qd = j.quoteDate || todayISO();
  const valid = iso(addDays(parseISO(qd), num(p.validity) || 30));
  doc.text('Nº ' + j.quoteNo, W - M, y - 6, { align: 'right' });
  doc.text('Fecha: ' + fmtDate(qd), W - M, y - 1, { align: 'right' });
  doc.text('Válido hasta: ' + fmtDate(valid), W - M, y + 4, { align: 'right' });
  y += 12;
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...INK); doc.setFontSize(10); doc.text('CLIENTE', M, y);
  doc.setFont('helvetica', 'normal'); y += 5.5;
  [j.name, [j.addr, j.zone].filter(Boolean).join(', '), j.phone].filter(Boolean).forEach((l) => { doc.text(l, M, y); y += 5; });
  y += 4;
  doc.setFont('helvetica', 'bold'); doc.text('TRABAJO', M, y); doc.setFont('helvetica', 'normal'); y += 5.5;
  doc.splitTextToSize(j.title + (j.date ? ' (previsto: ' + fmtDate(j.date) + ')' : ''), W - 2 * M).forEach((l) => { doc.text(l, M, y); y += 5; });
  y += 5;
  doc.setFillColor(230, 241, 243); doc.rect(M, y - 5, W - 2 * M, 8, 'F');
  doc.setFont('helvetica', 'bold'); doc.setTextColor(...TEAL); doc.text('Concepto', M + 3, y); doc.text('Importe', W - M - 3, y, { align: 'right' });
  y += 9; doc.setFont('helvetica', 'normal'); doc.setTextColor(...INK);
  j.lines.filter((l) => l.t || num(l.e)).forEach((l) => {
    const parts = doc.splitTextToSize(l.t || 'Concepto', W - 2 * M - 40);
    if (y + parts.length * 5 > 250) { doc.addPage(); y = 25; }
    parts.forEach((pt, i) => doc.text(pt, M + 3, y + i * 5));
    doc.text(eur(num(l.e)), W - M - 3, y, { align: 'right' });
    y += parts.length * 5 + 2; doc.setDrawColor(207, 219, 221); doc.line(M, y - 3, W - M, y - 3); y += 2;
  });
  if (y > 220) { doc.addPage(); y = 25; }
  y += 3; const X1 = W - M - 75, X2 = W - M - 3;
  const row = (a, b, color, bold) => { doc.setTextColor(...(color || INK)); doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.text(a, X1, y); doc.text(b, X2, y, { align: 'right' }); y += 6; };
  row('Suma', eur(t.sub));
  if (t.disc) { row((p.promoName || 'Descuento') + ' (' + t.pct + ' %)', '-' + eur(t.disc), OR, true); row('Base imponible', eur(t.base)); }
  row(num(j.iva) ? 'IVA ' + num(j.iva) + ' %' : 'IVA (no aplicable)', eur(t.tax));
  doc.setDrawColor(...TEAL); doc.setLineWidth(0.6); doc.line(X1, y - 3, W - M, y - 3); y += 3;
  doc.setFontSize(15); row('TOTAL', eur(t.total), TEAL, true); doc.setFontSize(10); doc.setLineWidth(0.2);
  y += 6;
  const notes = [
    j.quoteNotes,
    p.payment && 'Forma de pago: ' + p.payment,
    p.deposit && 'Señal: ' + p.deposit,
    p.conditions
  ].filter(Boolean);
  if (notes.length) {
    doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.text('CONDICIONES', M, y); y += 5.5; doc.setFont('helvetica', 'normal'); doc.setTextColor(...MUT);
    notes.forEach((n) => doc.splitTextToSize(n, W - 2 * M).forEach((l) => { if (y > 275) { doc.addPage(); y = 25; } doc.text(l, M, y); y += 5; }));
  }
  if (t.disc) {
    y += 4; if (y > 270) { doc.addPage(); y = 25; }
    doc.setTextColor(...OR); doc.setFont('helvetica', 'bold');
    doc.text(doc.splitTextToSize(`${p.promoName}: ${t.pct} % de descuento por reservar antes del ${fmtDate(iso(addDays(parseISO(p.promoBookBy), 1)))} un trabajo entre el ${fmtDate(p.promoFrom)} y el ${fmtDate(p.promoTo)}.`, W - 2 * M), M, y);
  }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...MUT);
  doc.text('Gracias por confiar en ' + (p.biz || 'Mi Vecino Perfecto') + '.', W / 2, 288, { align: 'center' });
  const safe = (j.name || 'cliente').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  render();
  return { blob: doc.output('blob'), name: 'presupuesto-' + j.quoteNo + '-' + safe + '.pdf' };
}

/* ---------- Sincronización entre dispositivos (hoja de Google del buzón) ----------
   Cada dispositivo guarda todo en local y, con internet, sube sus cambios y baja los de los demás.
   Gana el cambio más reciente; si un pedido cambió en dos sitios a la vez, se juntan sus mensajes y fotos. */
const SYNC_LOCAL = ['ordersUrl', 'ordersChecked', 'lastBackup'];
const newSyncState = () => ({ cursor: 0, dirty: {}, base: {}, baseUpd: {}, setUpd: 0, setDirty: false, sent: {}, joined: false, lastOk: '' });
const SY = { pauseUntil: 0, st: newSyncState(), snap: {}, snapSet: '', ready: false, busy: false, err: '', timer: null, again: false, tried: {} };
const sharedSettings = () => { const o = { ...S.settings }; SYNC_LOCAL.forEach((k) => delete o[k]); return o; };
const snapOf = (j) => { const { upd, ...rest } = j; return JSON.stringify(rest); };
function syncInit() {
  SY.snap = {}; for (const j of S.jobs) SY.snap[j.id] = snapOf(j);
  SY.snapSet = JSON.stringify(sharedSettings()); SY.ready = true;
}
function trackChanges() {
  if (!SY.ready) return;
  const now = Date.now(); const seen = new Set();
  for (const j of S.jobs) {
    seen.add(j.id); const s = snapOf(j);
    if (SY.snap[j.id] !== s) { SY.snap[j.id] = s; j.upd = now; SY.st.dirty[j.id] = { upd: now }; }
  }
  for (const id of Object.keys(SY.snap)) if (!seen.has(id)) { delete SY.snap[id]; SY.st.dirty[id] = { upd: now, del: true }; }
  const ss = JSON.stringify(sharedSettings());
  if (SY.snapSet !== ss) { SY.snapSet = ss; SY.st.setUpd = now; SY.st.setDirty = true; }
}
function syncConf() {
  const raw = String(S.settings.ordersUrl || '').trim(); if (!raw) return null;
  try { const u = new URL(raw); const k = u.searchParams.get('k'); return k ? { url: u.origin + u.pathname, k } : null; } catch (e) { return null; }
}
/* ---------- Enlace de conexión: lleva el código del buzón en la parte # del enlace (no llega a ningún servidor) ---------- */
const b64u = (t) => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (t) => { try { return decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return ''; } };
const validCode = (c) => { try { const u = new URL(c); return /(^|\.)google\.com$/.test(u.hostname) && u.pathname.endsWith('/exec') && !!u.searchParams.get('k'); } catch (e) { return false; } };
function codeFromText(t) {
  t = String(t || '').trim(); if (!t) return '';
  const m = t.match(/#conectar=([A-Za-z0-9_-]+)/); if (m) { const c = unb64u(m[1]); return validCode(c) ? c : ''; }
  const g = t.match(/https:\/\/script\.google(?:usercontent)?\.com\/\S+/); if (g && validCode(g[0])) return g[0];
  return '';
}
const linkFor = (code) => location.origin + location.pathname + '#conectar=' + b64u(code);
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
function connectWith(code) {
  const same = String(S.settings.ordersUrl || '').trim() === code;
  S.settings.ordersUrl = code; SY.err = ''; SY.pauseUntil = 0; save();
  if (!same) fetchOrders(true).then(() => doSync(true)); else doSync(true);
}
/* Lee lo que hay escrito en el campo "Código del buzón" (en iPhone el campo no avisa al pulsar un botón) */
function commitCodeField(quiet) {
  const f = document.querySelector('[data-set="ordersUrl"]'); if (!f) return null;
  const v = f.value.trim(); if (!v || v === String(S.settings.ordersUrl || '').trim()) return null;
  const c = codeFromText(v);
  if (c) { connectWith(c); return true; }
  if (!quiet) toast(L('Toto nie je platný kód. Skopíruj celý odkaz od Laury a vlož ho znova.', 'Eso no es un código válido. Copia el enlace completo que te mandó Laura y pégalo otra vez.'), 6000);
  return false;
}
/* Si se abre un enlace #conectar=…: guarda el código y quita la clave de la barra de direcciones */
function takeConnectLink() {
  const m = location.hash.match(/^#conectar=([A-Za-z0-9_-]+)/); if (!m) return false;
  const c = codeFromText(location.hash);
  history.replaceState(null, '', location.pathname + (c ? '#conectar/ok' : '#conectar/mal'));
  if (c) { S.connectedNow = c; connectWith(c); }
  return true;
}
async function shareText(t, okMsg) {
  if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(t); toast(okMsg); } catch (e) { toast(L('Nepodarilo sa skopírovať.', 'No se ha podido copiar.')); }
}
const hasDirty = () => Object.keys(SY.st.dirty).length > 0 || SY.st.setDirty;
function scheduleSync(ms = 4000) { if (!syncConf()) return; clearTimeout(SY.timer); SY.timer = setTimeout(() => doSync(false), ms); }
async function apiPost(conf, body) {
  const r = await fetch(conf.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, k: conf.k }) });
  return r.json();
}
const mergeById = (a, b) => { const m = new Map(); [...(a || []), ...(b || [])].forEach((e) => { if (e && e.id && !m.has(e.id)) m.set(e.id, e); }); return [...m.values()].sort((x, y) => new Date(x.at) - new Date(y.at)); };
const typing = () => { const a = document.activeElement; return a && a.closest && a.closest('#main') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };

async function doSync(manual) {
  const conf = syncConf();
  if (!conf) { if (manual) toast(L('Najprv vlož kód schránky.', 'Primero pega el código del buzón.')); return false; }
  if (SY.busy) { SY.again = true; return false; }
  if (!manual && !navigator.onLine) return false;
  if (!manual && SY.pauseUntil > Date.now()) return false;
  SY.busy = true; let changed = false;
  const st = SY.st;
  try {
    await flush(true);
    if (!st.joined) {
      for (const j of S.jobs) if (!st.dirty[j.id]) st.dirty[j.id] = { upd: j.upd || 1 };
      if (!st.setDirty) { st.setDirty = true; st.setUpd = 1; }
    }
    const sent = JSON.parse(JSON.stringify(st.dirty)); const sentSet = st.setDirty ? st.setUpd : null;
    /* 1. Fotos nuevas de los pedidos cambiados */
    for (const id of Object.keys(sent)) {
      const j = jobById(id); if (!j) continue;
      for (const pid of j.photos || []) {
        if (st.sent[pid]) continue;
        const b = await DB.getPhoto(pid); if (!b) continue;
        const r = await apiPost(conf, { action: 'putPhoto', id: pid, data: (await blobToDataURL(b)).split(',')[1] });
        if (r.ok) st.sent[pid] = 1; else if (r.error === 'clave') throw new Error('clave');
      }
    }
    /* 2. Cambios: subir lo nuestro y bajar lo de los demás */
    const sentSnap = {};
    const changes = Object.keys(sent).map((id) => {
      const j = jobById(id);
      const prev = st.baseUpd[id] || 0;
      if (sent[id].del || !j) return { id, tipo: 'job', upd: sent[id].upd, prev, deleted: true };
      sentSnap[id] = snapOf(j);
      return { id, tipo: 'job', upd: j.upd || sent[id].upd, prev, data: JSON.parse(JSON.stringify(j)) };
    });
    if (sentSet !== null) changes.push({ id: 'settings', tipo: 'settings', upd: sentSet, data: sharedSettings() });
    const res = await apiPost(conf, { action: 'sync', since: st.cursor, changes });
    /* Si el programa de Google aún no tiene la sincronización, no insistir (no gastar el cupo del formulario) */
    if (!res.ok && res.error !== 'clave') { SY.pauseUntil = Date.now() + 3600000; throw new Error('servidor'); }
    if (!res.ok) throw new Error(res.error || 'sync');
    changed = applyRows(res.rows || [], sent);
    for (const id of Object.keys(sent)) if (st.dirty[id] && st.dirty[id].upd === sent[id].upd) {
      delete st.dirty[id];
      if (sentSnap[id]) { st.base[id] = sentSnap[id]; st.baseUpd[id] = (jobById(id) || {}).upd || sent[id].upd; } else { delete st.base[id]; delete st.baseUpd[id]; }
    }
    if (sentSet !== null && st.setUpd === sentSet) st.setDirty = false;
    st.cursor = res.cursor; st.joined = true; st.lastOk = new Date().toISOString(); SY.err = '';
    await flush(true);
    if (manual) toast(L('Synchronizované.', 'Sincronizado.'));
  } catch (e) {
    SY.err = e.message === 'clave' ? 'clave' : e.message === 'servidor' ? 'servidor' : 'red';
    if (manual && SY.err === 'servidor') toast(L('Program v Google ešte nevie synchronizovať. Laura ho musí aktualizovať.', 'El programa de Google aún no sabe sincronizar. Laura tiene que actualizarlo.'), 6000);
    else if (manual) toast(SY.err === 'clave' ? L('Kód schránky nie je správny.', 'El código del buzón no es correcto.') : L('Nepodarilo sa spojiť. Máš internet?', 'No se ha podido conectar. ¿Hay internet?'));
  } finally { SY.busy = false; }
  if (changed || manual || route().screen === 'ajustes') { if (!typing()) render(); }
  fetchMissingPhotos(conf);
  if (SY.again || hasDirty()) { SY.again = false; if (hasDirty() && !SY.err) scheduleSync(3000); }
  return !SY.err;
}

function applyRows(rows, sent = {}) {
  const st = SY.st; let changed = false;
  for (const r of rows) {
    if (r.tipo === 'settings') {
      if (!r.data || (st.setDirty && st.setUpd > r.upd)) continue;
      const keep = {}; SYNC_LOCAL.forEach((k) => { keep[k] = S.settings[k]; });
      const qc = Math.max(num(S.settings.quoteCounter), num(r.data.quoteCounter));
      const before = JSON.stringify(sharedSettings());
      S.settings = { ...DEFAULT_SETTINGS, ...r.data, ...keep, quoteCounter: qc };
      SY.snapSet = JSON.stringify(sharedSettings()); st.setDirty = false; st.setUpd = r.upd;
      if (qc !== num(r.data.quoteCounter)) { st.setDirty = true; st.setUpd = Date.now(); }
      if (before !== SY.snapSet) changed = true;
      continue;
    }
    const local = jobById(r.id); const ld = st.dirty[r.id];
    if (sent[r.id] && local && (local.upd || 0) === r.upd) continue; /* nuestro propio cambio, aceptado */
    if (r.deleted) {
      if (local && !(ld && ld.upd > r.upd)) { S.jobs = S.jobs.filter((x) => x.id !== r.id); delete SY.snap[r.id]; delete st.dirty[r.id]; delete st.base[r.id]; delete st.baseUpd[r.id]; changed = true; }
      continue;
    }
    if (!r.data) continue;
    if (!local) {
      if (ld && ld.del && ld.upd > r.upd) continue;
      ensureLog(r.data); S.jobs.push(r.data); SY.snap[r.id] = snapOf(r.data); st.base[r.id] = snapOf(r.data); st.baseUpd[r.id] = r.upd; delete st.dirty[r.id]; changed = true; continue;
    }
    if ((local.upd || 0) === r.upd) { st.base[r.id] = snapOf(r.data); st.baseUpd[r.id] = r.upd; continue; }
    let next = r.data;
    if (ld) {
      /* Cambiado en los dos sitios: de cada dato se queda el que cambió aquí; si no, el de fuera. Mensajes y fotos se juntan. */
      const base = st.base[r.id] ? JSON.parse(st.base[r.id]) : {};
      next = {};
      for (const k of new Set([...Object.keys(r.data), ...Object.keys(local)])) {
        next[k] = JSON.stringify(local[k]) !== JSON.stringify(base[k]) ? local[k] : r.data[k];
      }
      next.log = mergeById(local.log, r.data.log);
      next.photos = [...new Set([...(local.photos || []), ...(r.data.photos || [])])];
    }
    ensureLog(next);
    S.jobs = S.jobs.map((x) => (x.id === r.id ? next : x));
    st.base[r.id] = snapOf(r.data); st.baseUpd[r.id] = r.upd;
    if (snapOf(next) !== snapOf(r.data)) { next.upd = Date.now(); st.dirty[r.id] = { upd: next.upd }; }
    else { next.upd = r.upd; delete st.dirty[r.id]; }
    SY.snap[r.id] = snapOf(next);
    changed = true;
  }
  return changed;
}

async function fetchMissingPhotos(conf) {
  if (!conf || !navigator.onLine) return;
  let got = 0;
  for (const j of S.jobs) for (const pid of j.photos || []) {
    if (got >= 15 || SY.tried[pid]) continue;
    if (await DB.getPhoto(pid)) continue;
    SY.tried[pid] = 1;
    try {
      const r = await (await fetch(conf.url + '?k=' + encodeURIComponent(conf.k) + '&action=photo&id=' + encodeURIComponent(pid))).json();
      if (r.ok && r.data) { await DB.setPhoto(pid, b64ToBlob(r.data)); SY.st.sent[pid] = 1; got++; }
    } catch (e) { delete SY.tried[pid]; return; }
  }
  if (got) { const { screen, id } = route(); if (screen === 'ficha') loadPhotos(id); }
}
function syncStatusText() {
  if (!syncConf()) return '';
  if (SY.err === 'clave') return L('Kód schránky nie je správny.', 'El código del buzón no es correcto.');
  if (SY.err === 'servidor') return L('Program v Google treba aktualizovať.', 'Falta actualizar el programa de Google.');
  const pend = hasDirty();
  if (!SY.st.lastOk) return L('Ešte nesynchronizované.', 'Aún sin sincronizar.');
  const min = Math.round((Date.now() - new Date(SY.st.lastOk).getTime()) / 60000);
  const ago = min < 1 ? L('práve teraz', 'ahora mismo') : min < 60 ? L('pred ' + min + ' min', 'hace ' + min + ' min') : L('pred ' + Math.round(min / 60) + ' h', 'hace ' + Math.round(min / 60) + ' h');
  return L('Synchronizované ', 'Sincronizado ') + ago + '.' + (pend ? L(' Zmeny čakajú na internet.', ' Hay cambios esperando internet.') : '');
}
let syncTick = null;
function startSyncLoop() {
  window.addEventListener('online', () => doSync(false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') doSync(false); });
  clearInterval(syncTick); syncTick = setInterval(() => { if (document.visibilityState === 'visible') doSync(false); }, 60000);
  doSync(false);
}

/* ---------- Ejemplos ---------- */
/* ---------- Pedidos del formulario web (buzón de Google, ver google/) ---------- */
const WEB_KIND = { 'Reparación / reforma': 'Reforma', 'Albañilería': 'Albañilería', 'Electricidad': 'Electricidad', 'Fontanería': 'Fontanería', 'Pladur': 'Pladur', 'Suelos': 'Suelos', 'Carpintería': 'Carpintería', 'Impermeabilización': 'Impermeabilización', 'Pintura': 'Pintura' };
let ordersBusy = false;
function b64ToBlob(b64) {
  const bin = atob(b64); const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: 'image/jpeg' });
}
async function orderToJob(o) {
  const serv = String(o.servicios || '').split(',').map((x) => x.trim()).filter(Boolean);
  const kinds = serv.map((x) => WEB_KIND[x]).filter(Boolean);
  const kind = kinds.find((k) => k !== 'Reforma') || kinds[0] || 'Otro';
  const desc = String(o.descripcion || '').trim();
  const first = desc.split(/(?<=[.!?])\s|\n/)[0] || desc;
  const day = String(o.recibido || '').slice(0, 10) || todayISO();
  const j = newJob({ name: o.nombre, phone: o.telefono, email: o.email || '', zone: o.localidad, addr: o.direccion, kind, ch: 'web', at: o.recibido || undefined,
    title: first.length > 70 ? first.slice(0, 67).trim() + '…' : first || kind,
    avail: o.cuando || '',
    msg: 'Pedido de la web, ' + fmtDate(day) + ' ' + String(o.recibido || '').slice(11, 16) + '\nServicio: ' + serv.join(', ') + (o.cuando ? '\nCuándo: ' + o.cuando : '') + '\n\n' + desc });
  j.id = 'web-' + o.id; /* mismo id en todos los dispositivos: así no se duplica al sincronizar */
  j.createdAt = day; j.bookedOn = day; j.webId = o.id;
  for (const b64 of o.fotos || []) {
    try { const pid = uid(); await DB.setPhoto(pid, b64ToBlob(b64)); j.photos.push(pid); } catch (e) { /* foto dañada */ }
  }
  return j;
}
async function fetchOrders(manual) {
  const base = String(S.settings.ordersUrl || '').trim();
  if (!base) { if (manual) toast(L('Najprv vlož kód schránky.', 'Primero pega el código del buzón.')); return; }
  if (ordersBusy || (!manual && !navigator.onLine)) return;
  ordersBusy = true;
  let added = 0;
  try {
    for (let round = 0; round < 10; round++) {
      const r = await fetch(base + (base.includes('?') ? '&' : '?') + 'action=list&t=' + Date.now());
      const res = await r.json();
      if (!res.ok) { toast(res.error === 'clave' ? L('Kód schránky nie je správny.', 'El código del buzón no es correcto.') : L('Schránka neodpovedá.', 'El buzón no responde.'), 5000); return; }
      const list = res.pedidos || [];
      if (!list.length) break;
      for (const o of list) {
        if (S.jobs.some((x) => x.webId === o.id) || (SY.st.dirty['web-' + o.id] || {}).del) continue;
        S.jobs.push(await orderToJob(o)); added++;
      }
      await flush();
      await fetch(base + (base.includes('?') ? '&' : '?') + 'action=ack&ids=' + encodeURIComponent(list.map((o) => o.id).join(',')));
      if (!res.quedan) break;
    }
    S.settings.ordersChecked = new Date().toISOString(); save();
    if (added) { toast(added === 1 ? L('1 nová objednávka z webu.', '1 pedido nuevo de la web.') : L(added + ' nové objednávky z webu.', added + ' pedidos nuevos de la web.'), 5000); render(); }
    else if (manual) { toast(L('Žiadne nové objednávky.', 'No hay pedidos nuevos.')); render(); }
  } catch (e) {
    if (added) render();
    if (manual) toast(L('Nepodarilo sa spojiť. Máš internet?', 'No se ha podido conectar. ¿Hay internet?'));
  } finally { ordersBusy = false; }
}
let lastAutoCheck = 0;
function autoCheckOrders() { if (Date.now() - lastAutoCheck < 120000) return; lastAutoCheck = Date.now(); fetchOrders(false); }
window.addEventListener('online', autoCheckOrders);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') autoCheckOrders(); });

function demo() {
  if (S.jobs.length && !confirm(L('Pridá sa 6 ukážkových zákaziek k tým, čo už máš. Pokračovať?', 'Se añadirán 6 trabajos de ejemplo a los que ya tienes. ¿Seguir?'))) return;
  const d = (n) => iso(addDays(new Date(), n));
  const LN = (arr) => arr.map(([t, e]) => ({ t, e: String(e) }));
  const EX = L(' (ukážka)', ' (ejemplo)');
  const base = { email: '', msg: '', photos: [], quoteNo: '', quoteDate: '', quoteNotes: '', promo: null, iva: 21, createdAt: todayISO(), bookedOn: todayISO() };
  const ex = [
    { name: 'Carmen Ruiz' + EX, zone: 'Pozuelo de Alarcón', addr: 'Calle del Olmo 12', phone: '600 000 011', kind: 'Pladur', title: 'Tabique de pladur para despacho', st: 4, date: d(0), h: '09:00', notes: L('Druhý deň. Chýbajú špáry a dokončenie.', 'Segundo día. Faltan juntas y remates.'), lines: LN([['Placas y perfiles', 180], ['Mano de obra, 2 días', 360], ['Remates y pintura', 60]]) },
    { name: 'Javier Molina' + EX, zone: 'Las Rozas', addr: 'Avenida del Pinar 4', phone: '600 000 012', kind: 'Fontanería', title: 'Cambiar grifo de cocina', st: 3, date: d(0), h: '16:00', notes: L('Vziať flexi hadice 40 cm.', 'Llevar latiguillos de 40 cm.'), lines: LN([['Grifo y latiguillos', 75], ['Mano de obra', 60]]) },
    { name: 'Lucía Ortega' + EX, zone: 'Boadilla del Monte', addr: 'Calle de la Encina 8', phone: '600 000 013', kind: 'Impermeabilización', title: 'Humedad en la terraza', st: 1, date: d(1), h: '18:00', notes: L('Fľak pri odtoku. Majú psa.', 'Mancha junto al sumidero. Hay perro.'), lines: LN([['Limpieza y preparación', 90], ['Lámina impermeable', 210], ['Mano de obra', 300]]) },
    { name: 'Andrés Gil' + EX, zone: 'Majadahonda', addr: 'Calle del Roble 21', phone: '600 000 015', kind: 'Suelos', title: 'Suelo laminado en dos dormitorios', st: 2, date: '2027-01-18', h: '09:00', notes: L('28 m². Čaká na potvrdenie farby.', '28 m². Espera confirmar color.'), lines: LN([['Laminado y base', 420], ['Mano de obra', 480]]) },
    { name: 'Teresa Blanco' + EX, zone: 'Aravaca', addr: 'Calle del Tilo 3', phone: '600 000 016', kind: 'Electricidad', title: 'Enchufes y lámparas del salón', st: 5, date: d(-2), h: '10:00', notes: L('Platí cez Bizum.', 'Paga por Bizum.'), lines: LN([['Mecanismos', 45], ['Mano de obra', 120]]) },
    { name: 'Pablo Serrano' + EX, zone: 'Pozuelo de Alarcón', addr: 'Calle del Fresno 17', phone: '600 000 017', kind: 'Carpintería', title: 'Puerta que roza y dos estanterías', st: 0, date: '', h: '', notes: L('Sadrokartónová stena, vziať hmoždinky.', 'Pared de pladur, llevar tacos.'), lines: LN([['Material', 40], ['Mano de obra', 110]]) }
  ];
  ex.forEach((x) => S.jobs.push({ ...base, ...x, id: uid() }));
  save(); go('hoy'); render(); toast(L('Ukážky nahrané. Zmaž ich jednotlivo alebo cez "Zmazať všetky údaje".', 'Ejemplos cargados. Bórralos uno a uno o con "Borrar todos los datos".'));
}

/* ---------- Arranque ---------- */
async function start() {
  await DB.open();
  try {
    const [jobs, settings] = await Promise.all([DB.get('jobs'), DB.get('settings')]);
    if (Array.isArray(jobs)) { S.jobs = jobs; S.jobs.forEach(ensureLog); }
    const sy = await DB.get('sync'); if (sy) SY.st = { ...newSyncState(), ...sy };
    if (settings) S.settings = { ...DEFAULT_SETTINGS, ...settings };
  } catch (e) { /* primer arranque */ }
  /* Texto compartido desde WhatsApp (Android: Compartir > Mi Vecino) */
  const qs = new URLSearchParams(location.search);
  const shared = [qs.get('title'), qs.get('text'), qs.get('url')].filter(Boolean).join('\n');
  if (shared) {
    S.pasteText = shared; S.draft = parseMsg(shared);
    history.replaceState(null, '', location.pathname + '#nuevo');
  }
  syncInit();
  takeConnectLink();
  dailyStatuses();
  render();
  autoCheckOrders();
  startSyncLoop();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const hadSW = !!navigator.serviceWorker.controller;
    /* Cuando se publica una versión nueva, recarga una vez para mostrarla */
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !window.__reloaded) { window.__reloaded = true; flush().then(() => location.reload()); } });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
start();
