/* Mi Vecino Perfecto: app de trabajos para Michal.
   Todo se guarda en el propio móvil (IndexedDB). Sin servidor, sin cuentas. */
'use strict';

const APP_VERSION = '1.1.1';

/* ---------- Constantes ---------- */
const ST = ['Nové', 'Obhliadka', 'Ponuka odoslaná', 'Prijaté', 'Prebieha', 'Hotové, nezaplatené', 'Zaplatené', 'Zrušené'];
const ST_SHORT = ['Nové', 'Obhliadka', 'Ponuka odoslaná', 'Prijaté', 'Prebieha', 'Nezaplatené', 'Zaplatené', 'Zrušené'];
const COL = [['#c2490a', '#ffffff'], ['#ffe9d6', '#8c380b'], ['#e6edf5', '#1f4468'], ['#d3eaed', '#0f4c55'], ['#0f4c55', '#ffffff'], ['#ffe9d6', '#8c380b'], ['#ebeff0', '#43565a'], ['#ebeff0', '#43565a']];
/* Texto para Michal en eslovaco; MONTHS (español) solo sirve para leer los mensajes de los clientes */
const DAYS = ['nedeľa', 'pondelok', 'utorok', 'streda', 'štvrtok', 'piatok', 'sobota'];
const DAYS_SHORT = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
const MES = ['januára', 'februára', 'marca', 'apríla', 'mája', 'júna', 'júla', 'augusta', 'septembra', 'októbra', 'novembra', 'decembra'];
const KIND_SK = { 'Fontanería': 'Vodoinštalácia', 'Electricidad': 'Elektrina', 'Pladur': 'Sadrokartón', 'Suelos': 'Podlahy', 'Carpintería': 'Stolárske práce', 'Impermeabilización': 'Hydroizolácia (vlhkosť)', 'Albañilería': 'Murárske práce', 'Pintura': 'Maľovanie', 'Reforma': 'Rekonštrukcia', 'Otro': 'Iné' };
const kindSK = (k) => KIND_SK[k] || k;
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
  lastBackup: ''
};
/* Ajustes que faltan por rellenar (se avisan en la app) */
const REQUIRED = [['phone', 'telefón'], ['nif', 'NIF'], ['payment', 'spôsob platby'], ['email', 'e-mail']];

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
const longDate = (s) => { const d = parseISO(s); return DAYS[d.getDay()] + ' ' + d.getDate() + '. ' + MES[d.getMonth()]; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const shortDate = (s) => { const d = parseISO(s); return DAYS_SHORT[d.getDay()] + ' ' + d.getDate() + '. ' + (d.getMonth() + 1) + '.'; };
const skDate = (s) => { const d = parseISO(s); return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(); };
const fmtDate = (s) => { const d = parseISO(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const digits = (s) => String(s || '').replace(/\D/g, '');
const waNumber = (phone) => { let d = digits(phone); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9) d = '34' + d; return d; };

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
async function flush() { clearTimeout(saveTimer); try { await DB.set('jobs', S.jobs); await DB.set('settings', S.settings); } catch (e) { toast('Nepodarilo sa uložiť. Je v mobile dosť miesta?'); } }
window.addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

const jobById = (id) => S.jobs.find((j) => j.id === id);
const zonesList = () => S.settings.zones.split(/\n|,/).map((z) => z.trim()).filter(Boolean);
const missingSettings = () => REQUIRED.filter(([k]) => !String(S.settings[k] || '').trim()).map(([, l]) => l);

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
  if (!p.promoOn) return 'Akcia je vypnutá v Nastaveniach.';
  if (booked > p.promoBookBy) return 'Objednal ' + skDate(booked) + ', po termíne ' + skDate(p.promoBookBy) + '.';
  if (!j.date) return 'Objednal včas. Platí, ak bude práca od ' + skDate(p.promoFrom) + ' do ' + skDate(p.promoTo) + '.';
  if (j.date >= p.promoFrom && j.date <= p.promoTo) return 'Objednal ' + skDate(booked) + ' a práca je ' + skDate(j.date) + '.';
  return 'Práca je ' + skDate(j.date) + ', mimo termínu akcie.';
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
  const availText = [...new Set(avail.map((a) => availSK(a.toLowerCase())))].join(', ');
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
    notes: d.avail ? 'Môže: ' + d.avail : '', msg: d.msg || '',
    promo: null, iva: num(S.settings.ivaDefault), lines: [{ t: 'Material', e: '' }, { t: 'Mano de obra', e: '' }],
    photos: [], quoteNo: '', quoteDate: '', quoteNotes: ''
  };
}
const statusBadge = (j) => `<span class="badge" style="background:${COL[j.st][0]};color:${COL[j.st][1]}">${esc(ST_SHORT[j.st])}</span>`;
const whenText = (j) => (j.date ? shortDate(j.date) + (j.h ? ', ' + j.h : '') : 'Bez dátumu');
const placeText = (j) => [j.name || 'Bez mena', j.zone].filter(Boolean).join(', ');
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
const TAB_LIST = [['hoy', 'Dnes'], ['trabajos', 'Zákazky'], ['nuevo', 'Nová'], ['agenda', 'Kalendár'], ['ajustes', 'Nastavenia']];

function setHead(h, sub, back) {
  $('#heading').textContent = h;
  $('#subheading').textContent = sub || '';
  $('#back').hidden = !back;
  document.title = h + ' · Mi Vecino';
}
function renderTabs(screen) {
  const active = { ficha: 'trabajos', presupuesto: 'trabajos', copia: 'ajustes' }[screen] || screen;
  $('#tabs').innerHTML = TAB_LIST.map(([id, label]) => `<button data-go="${id}" ${active === id ? 'aria-current="page"' : ''}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id]}"/></svg>${label}</button>`).join('');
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

const SCREENS = {
  hoy() {
    const t = todayISO();
    const today = S.jobs.filter((j) => j.date === t && j.st < 7).sort(byWhen);
    const tom = iso(addDays(new Date(), 1));
    const tomorrow = S.jobs.filter((j) => j.date === tom && j.st < 7).sort(byWhen);
    const n = today.length;
    setHead(cap(longDate(t)), n ? 'Dnes: ' + n + (n === 1 ? ' zákazka' : n < 5 ? ' zákazky' : ' zákaziek') : 'Dnes nemáš žiadnu zákazku', false);
    const pend = S.jobs.filter((j) => j.st === 0 || j.st === 1 || j.st === 5).sort(byWhen);
    const miss = missingSettings();
    const days = S.settings.lastBackup ? Math.floor((Date.now() - new Date(S.settings.lastBackup).getTime()) / 86400000) : null;
    let out = '';
    if (miss.length) out += `<div class="banner warn"><span>Na cenové ponuky chýbajú údaje: ${esc(miss.join(', '))}.</span><button class="link-btn" data-go="ajustes">Doplniť</button></div>`;
    if (!S.jobs.length) {
      out += `<div class="empty"><p>Zatiaľ nemáš uložené žiadne zákazky.</p><p class="small">Keď ti príde objednávka cez WhatsApp, skopíruj správu a stlač <strong>Nová</strong>.</p><button class="btn orange" data-go="nuevo">Nová zákazka</button></div>`;
    }
    if (today.length) out += `<div class="stack">${today.map(cardHTML).join('')}</div>`;
    if (tomorrow.length) out += `<section><h2>Zajtra</h2>${tomorrow.map(rowHTML).join('')}</section>`;
    if (pend.length) {
      out += `<section><h2>Treba vybaviť</h2>${pend.map((j) => `<button class="list-item" data-open="${j.id}"><span class="l"><span class="t" style="font-size:16px">${j.st === 5 ? 'Vybrať peniaze' : j.st === 0 ? 'Odpovedať' : 'Obhliadka a ponuka'}</span><span class="muted small">${esc(placeText(j))} · ${esc(kindSK(j.kind))}</span></span><span class="amount">${j.st === 5 ? eur(sums(j).total) : ''}</span></button>`).join('')}</section>`;
    }
    const bkTxt = days === null ? 'Ešte si nespravil žiadnu zálohu.' : days === 0 ? 'Záloha spravená dnes.' : 'Posledná záloha pred ' + days + (days === 1 ? ' dňom.' : ' dňami.');
    out += `<div class="banner ${S.jobs.length && (days === null || days > 7) ? 'warn' : ''}"><span>Všetko sa ukladá v tomto mobile a funguje aj bez signálu. ${bkTxt}</span><button class="link-btn" data-act="backup">Zálohovať</button></div>`;
    return out;
  },

  trabajos() {
    setHead('Zákazky', 'Otvorené: ' + S.jobs.filter((j) => j.st < 6).length, false);
    const groups = [(j) => j.st < 6, (j) => j.st >= 2 && j.st <= 5, (j) => j.st >= 6];
    const q = S.search.trim().toLowerCase();
    const list = S.jobs.filter(groups[S.filter]).filter((j) => !q || [j.name, j.zone, j.title, kindSK(j.kind), j.phone, j.addr, j.notes].join(' ').toLowerCase().includes(q)).sort(byWhen);
    return `<input class="in" type="search" id="search" placeholder="Hľadať meno, obec, prácu…" value="${esc(S.search)}" aria-label="Hľadať">
      <div class="grid3">${['Otvorené', 'Na uzavretie', 'Hotové'].map((l, i) => `<button class="seg" data-filter="${i}" aria-pressed="${S.filter === i}">${l}</button>`).join('')}</div>
      <div id="joblist">${list.length ? list.map(rowHTML).join('') : '<p class="muted">V tejto skupine nie sú žiadne zákazky.</p>'}</div>`;
  },

  agenda() {
    const now = new Date();
    const monday = addDays(now, -((now.getDay() + 6) % 7) + S.weekOffset * 7);
    const days = [...Array(7)].map((_, i) => iso(addDays(monday, i)));
    const lbl = parseISO(days[0]).getDate() + '. ' + MES[parseISO(days[0]).getMonth()] + ' – ' + parseISO(days[6]).getDate() + '. ' + MES[parseISO(days[6]).getMonth()];
    setHead('Kalendár', lbl, false);
    const t = todayISO();
    const noDate = S.jobs.filter((j) => !j.date && j.st < 6);
    return `<div class="grid3"><button class="seg" data-week="-1">Predošlý</button><button class="seg" data-week="0" aria-pressed="${S.weekOffset === 0}">Tento týždeň</button><button class="seg" data-week="1">Ďalší</button></div>
      <div>${days.map((d) => {
        const js = S.jobs.filter((j) => j.date === d && j.st < 7).sort(byWhen);
        const dd = parseISO(d);
        return `<div class="day"><div class="dl" style="color:${d === t ? '#c2490a' : '#14262a'}"><div class="small" style="font-weight:600">${DAYS_SHORT[dd.getDay()]}</div><div class="n">${dd.getDate()}</div></div><div class="dj">${js.length ? js.map((j) => `<button class="chip" data-open="${j.id}" style="background:${COL[j.st][0]};color:${COL[j.st][1]}"><strong>${esc(j.h || '--:--')}</strong> ${esc(kindSK(j.kind))}<br>${esc(placeText(j))}</button>`).join('') : '<span class="muted" style="padding-top:10px">Voľno</span>'}</div></div>`;
      }).join('')}</div>
      ${noDate.length ? `<section><h2>Bez dátumu</h2>${noDate.map(rowHTML).join('')}</section>` : ''}`;
  },

  nuevo() {
    setHead('Nová zákazka', 'Vlož správu a appka vytiahne údaje', false);
    const d = S.draft;
    let out = `<div class="stack">
      <label class="f" for="paste">Správa od zákazníka (WhatsApp, e-mail…)</label>
      <textarea id="paste" class="in paste" placeholder="Vo WhatsAppe podrž správu, daj Kopírovať a vlož ju sem.">${esc(S.pasteText)}</textarea>
      <div class="grid2"><button class="btn ghost" data-act="paste">Vložiť</button><button class="btn" data-act="parse">Vyplniť kartu</button></div>
      <button class="link-btn" style="align-self:flex-start;padding:0" data-act="manual">Alebo vyplniť ručne, bez správy</button>
    </div>`;
    if (d) {
      out += `<div class="stack">
        ${d.found && d.found.length ? `<div class="found">Našiel som: ${esc(d.found.join(', '))}. Skontroluj a oprav, čo treba.</div>` : d.msg ? '<div class="found">Nenašiel som jasné údaje. Doplň ich ručne.</div>' : ''}
        ${draftField('name', 'Zákazník', d.name)}
        ${draftField('phone', 'Telefón', d.phone, 'tel')}
        ${draftField('zone', 'Obec', d.zone, 'text', 'zones')}
        ${draftField('addr', 'Adresa', d.addr)}
        <label class="f inline">Druh<select class="in" data-draft="kind">${kindOptions(d.kind)}</select></label>
        ${draftField('title', 'Práca', d.title)}
        <p class="help" style="margin-top:-6px">"Práca" je po španielsky, lebo sa ukáže zákazníkovi v ponuke.</p>
        ${draftField('date', 'Deň', d.date, 'date')}
        ${draftField('avail', 'Môže', d.avail)}
        <datalist id="zones">${zonesList().map((z) => `<option value="${esc(z)}">`).join('')}</datalist>
        <button class="btn orange" data-act="saveDraft">Uložiť zákazku</button>
      </div>`;
    }
    out += `<details><summary>Rýchla odpoveď pre WhatsApp</summary><p class="help" style="margin:8px 0">Aby ti zákazníci poslali údaje v poriadku. Je po španielsky, pre zákazníkov. Skopíruj ju a ulož vo WhatsApp Business: Nástroje pre firmy, Rýchle odpovede.</p><p class="msg-orig" style="color:var(--ink)" lang="es">${esc(S.settings.waReply)}</p><button class="btn ghost" style="margin-top:10px" data-act="copyReply">Kopírovať odpoveď</button></details>`;
    return out;
  },

  ficha(id) {
    const j = jobById(id);
    if (!j) { setHead('Zákazka sa nenašla', '', true); return '<p class="muted">Táto zákazka už neexistuje.</p>'; }
    setHead(kindSK(j.kind), placeText(j), true);
    const t = sums(j);
    return `<div class="grid3">
        <button class="btn ghost" data-act="call" ${j.phone ? '' : 'disabled'}>Volať</button>
        <button class="btn ghost" data-act="wa" ${j.phone ? '' : 'disabled'}>WhatsApp</button>
        <button class="btn ghost" data-act="maps" ${j.addr || j.zone ? '' : 'disabled'}>Navigovať</button>
      </div>
      <div class="stack">
        <label class="f inline">Stav<select class="in" data-job="st" style="font-weight:600">${ST.map((s, i) => `<option value="${i}" ${i === j.st ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label class="f inline">Deň<input class="in" type="date" data-job="date" value="${esc(j.date)}"></label>
        <label class="f inline">Čas<input class="in" type="time" data-job="h" value="${esc(j.h)}"></label>
      </div>
      <div class="stack">
        ${jobField(j, 'name', 'Zákazník')}
        ${jobField(j, 'phone', 'Telefón', 'tel')}
        ${jobField(j, 'zone', 'Obec', 'text', 'zones')}
        ${jobField(j, 'addr', 'Adresa')}
        <label class="f inline">Druh<select class="in" data-job="kind">${kindOptions(j.kind)}</select></label>
        ${jobField(j, 'title', 'Práca (ES)')}
        <datalist id="zones">${zonesList().map((z) => `<option value="${esc(z)}">`).join('')}</datalist>
      </div>
      <label class="f">Poznámky<textarea class="in" data-job="notes" rows="3">${esc(j.notes)}</textarea></label>
      ${j.msg ? `<details><summary>Pôvodná správa (po španielsky)</summary><div class="msg-orig" lang="es">${esc(j.msg)}</div></details>` : ''}
      <div class="stack">
        <h2>Fotky</h2>
        <div class="photos" id="photos">${j.photos.map((p) => `<figure data-photo="${p}"><img alt="Fotka zákazky"><button class="del" data-delphoto="${p}" aria-label="Zmazať fotku">×</button></figure>`).join('')}</div>
        <label class="btn dashed" style="display:flex;align-items:center;justify-content:center">Pridať fotku<input type="file" accept="image/*" id="photoInput" hidden multiple></label>
      </div>
      <button class="btn orange big" data-go="presupuesto/${j.id}"><span>Cenová ponuka${j.quoteNo ? ' č. ' + esc(j.quoteNo) : ''}</span><span>${eur(t.total)}</span></button>
      <p class="small muted">Objednané <input type="date" data-job="bookedOn" value="${esc(j.bookedOn || j.createdAt)}" aria-label="Dátum objednávky" style="border:0;border-bottom:1px solid var(--line);font-size:14px;color:var(--muted);background:transparent">. Podľa toho sa určí, či platí akcia.</p>
      <button class="btn danger" data-act="delete">Zmazať túto zákazku</button>`;
  },

  presupuesto(id) {
    const j = jobById(id);
    if (!j) { setHead('Zákazka sa nenašla', '', true); return ''; }
    setHead('Cenová ponuka' + (j.quoteNo ? ' č. ' + j.quoteNo : ''), placeText(j), true);
    const p = S.settings;
    const miss = missingSettings();
    return `${miss.length ? `<div class="banner warn"><span>V PDF bude chýbať: ${esc(miss.join(', '))}.</span><button class="link-btn" data-go="ajustes">Doplniť</button></div>` : ''}
      <p class="help">Ponuka pre zákazníka je po španielsky. Položky vyber zo zoznamu a text sa doplní sám.</p>
      <div class="stack">
        <div class="line muted small" style="font-weight:600"><span>Položka (ES)</span><span style="text-align:right">Suma bez DPH</span><span></span></div>
        <div id="lines" class="stack">${j.lines.map((l, i) => lineHTML(l, i)).join('')}</div>
        <label class="f">Pridať položku<select class="in" id="addConcept"><option value="">Vybrať…</option>${CONCEPTS.map((c, i) => `<option value="${i}">${esc(c[0])}</option>`).join('')}<option value="free">Iná (napíšem sám)</option></select></label>
        ${p.rate || p.travel ? `<p class="help">Tvoje ceny: ${esc([p.rate && 'hodina ' + p.rate, p.travel && 'doprava ' + p.travel].filter(Boolean).join(', '))}</p>` : ''}
      </div>
      ${p.promoOn ? `<label class="promo"><input type="checkbox" id="promo" ${promoOn(j) ? 'checked' : ''}><span><strong>Zľava ${esc(p.promoPct)} % (akcia)</strong><br><span class="small" id="promoWhy">${esc(promoReason(j))}${j.promo !== null && j.promo !== undefined ? ' (zmenené ručne)' : ''}</span></span></label>` : ''}
      <div class="row"><span style="flex:1;font-weight:600">DPH (IVA)</span>${[0, 10, 21].map((v) => `<button class="seg" style="width:72px" data-iva="${v}" aria-pressed="${num(j.iva) === v}">${v ? v + ' %' : 'Bez DPH'}</button>`).join('')}</div>
      <p class="help" style="margin-top:-10px">10 % sa zvyčajne používa pri opravách v bytoch súkromných osôb, ak materiál netvorí viac ako 40 % ceny. Over si to u účtovníka (gestor).</p>
      <div class="totals" id="totals">${totalsHTML(j)}</div>
      <label class="f">Poznámka v ponuke (po španielsky, nepovinné)<textarea class="in" data-job="quoteNotes" rows="2" lang="es" placeholder="Napr.: Incluye retirada de escombros.">${esc(j.quoteNotes)}</textarea></label>
      <button class="btn orange" style="min-height:54px" data-act="sharePdf">Poslať PDF</button>
      <div class="grid2"><button class="btn ghost" data-act="downloadPdf">Stiahnuť PDF</button><button class="btn ghost" data-act="waText">Poslať ako text</button></div>
      <p class="help">"Poslať PDF" otvorí menu Zdieľať: vyber WhatsApp a zákazníka. Ak to mobil nevie, PDF sa stiahne a priložíš ho sám.</p>`;
  },

  ajustes() {
    setHead('Nastavenia', 'Údaje firmy a záloha', false);
    const p = S.settings;
    const ES = ' <span class="help">(po španielsky, vidí zákazník)</span>';
    const f = (k, label, type = 'text', ph = '', req = false) => `<label class="f"><span>${label}${req && !String(p[k] || '').trim() ? '<span class="todo">DOPLNIŤ</span>' : ''}</span><input class="in" type="${type}" data-set="${k}" value="${esc(p[k])}" placeholder="${esc(ph)}"></label>`;
    const ta = (k, label, ph = '', help = '') => `<label class="f"><span>${label}</span><textarea class="in" data-set="${k}" rows="3" placeholder="${esc(ph)}">${esc(p[k])}</textarea>${help ? `<span class="help">${help}</span>` : ''}</label>`;
    return `<p class="help">Údaje označené DOPLNIŤ sa tlačia na cenové ponuky. Kým sú prázdne, v PDF nebudú.</p>
      <section class="stack"><h2>Firma</h2>
        ${f('biz', 'Obchodný názov', 'text', 'Mi Vecino Perfecto')}
        ${f('owner', 'Meno a priezvisko', 'text', 'Michal …')}
        ${f('nif', 'NIF / NIE (daňové číslo)', 'text', 'Napr.: X1234567L', true)}
        ${f('phone', 'Telefón', 'tel', 'Napr.: 600 000 000', true)}
        ${f('email', 'E-mail', 'email', 'Napr.: meno@gmail.com', true)}
        ${f('addr', 'Adresa (nepovinné)', 'text', '')}
        ${f('web', 'Web alebo Instagram (nepovinné)', 'text', 'Napr.: @mivecinoperfecto')}
      </section>
      <section class="stack"><h2>Ceny a platby</h2>
        <label class="f">Predvolená DPH (IVA)<select class="in" data-set="ivaDefault">${[21, 10, 0].map((v) => `<option value="${v}" ${num(p.ivaDefault) === v ? 'selected' : ''}>${v ? v + ' %' : 'Bez DPH'}</option>`).join('')}</select></label>
        ${f('rate', 'Hodinová sadzba (pre teba)', 'text', 'Napr.: 30 €/h')}
        ${f('travel', 'Doprava (pre teba)', 'text', 'Napr.: 15 € mimo Pozuela')}
        ${f('payment', 'Spôsob platby' + ES, 'text', 'Ej.: Bizum al 600 000 000, transferencia o efectivo', true)}
        ${f('deposit', 'Záloha od zákazníka, nepovinné' + ES, 'text', 'Ej.: 30 % al aceptar')}
        ${f('validity', 'Platnosť ponuky (dni)', 'number', '30')}
        ${ta('conditions', 'Podmienky na každej ponuke' + ES, 'Ej.: Cualquier trabajo no incluido se presupuestará aparte.')}
      </section>
      <section class="stack"><h2>Akcia</h2>
        <label class="row" style="gap:12px"><input type="checkbox" data-set="promoOn" ${p.promoOn ? 'checked' : ''} style="width:24px;height:24px;accent-color:#c2490a"><span>Akcia zapnutá</span></label>
        ${f('promoName', 'Názov akcie' + ES, 'text')}
        ${f('promoPct', 'Zľava (%)', 'number')}
        ${f('promoBookBy', 'Objednať najneskôr', 'date')}
        <div class="grid2">${f('promoFrom', 'Práce od', 'date')}${f('promoTo', 'do', 'date')}</div>
      </section>
      <section class="stack"><h2>Objednávky</h2>
        ${ta('zones', 'Obce, kde pracuješ', '', 'Jedna na riadok. Appka ich hľadá v správach.')}
        ${ta('waReply', 'Rýchla odpoveď pre WhatsApp' + ES)}
      </section>
      <section class="stack"><h2>Záloha</h2>
        <p class="help">Údaje sú len v tomto mobile. Ak sa mobil stratí alebo sa vymaže prehliadač, údaje zmiznú. Raz týždenne sprav zálohu a ulož ju na Google Drive, iCloud alebo si ju pošli e-mailom.</p>
        <button class="btn" data-act="backup">Zálohovať teraz</button>
        <label class="btn ghost" style="display:flex;align-items:center;justify-content:center">Obnoviť zo zálohy<input type="file" accept=".json,application/json" id="restoreInput" hidden></label>
      </section>
      <section class="stack"><h2>Skúška</h2>
        <button class="btn ghost" data-act="demo">Nahrať ukážkové zákazky</button>
        <button class="btn danger" data-act="wipe">Zmazať všetky údaje</button>
        <p class="help">Verzia ${APP_VERSION}. Ukladanie: ${DB.mode === 'idb' ? 'v mobile' : 'skúšobný režim (nemusí sa uložiť)'}.</p>
      </section>`;
  }
};

const kindOptions = (sel) => [...KINDS.map((k) => k[0]), 'Otro'].map((k) => `<option value="${esc(k)}" ${k === sel ? 'selected' : ''}>${esc(kindSK(k))}</option>`).join('');
const cardHTML = (j) => `<button class="card" data-open="${j.id}"><span class="hour">${esc(j.h || '--:--')}</span><span class="body"><span class="t">${esc(kindSK(j.kind))}</span><span class="muted" style="font-size:15px">${esc(placeText(j))}</span><span class="muted small" lang="es">${esc(j.title)}</span><span style="margin-top:4px">${statusBadge(j)}</span></span></button>`;
const rowHTML = (j) => `<button class="list-item" data-open="${j.id}"><span class="l"><span class="t">${esc(kindSK(j.kind))} · ${esc(j.name || 'Bez mena')}</span><span class="muted" style="font-size:15px">${esc(j.zone || '')}${j.zone ? ' · ' : ''}<span lang="es">${esc(j.title)}</span></span><span class="row small" style="gap:10px;margin-top:3px">${statusBadge(j)}<span class="muted">${esc(whenText(j))}</span></span></span></button>`;
const draftField = (k, label, v, type = 'text', list = '') => `<label class="f inline">${label}<input class="in" type="${type}" data-draft="${k}" value="${esc(v)}" ${list ? `list="${list}"` : ''}></label>`;
const jobField = (j, k, label, type = 'text', list = '') => `<label class="f inline">${label}<input class="in" type="${type}" data-job="${k}" value="${esc(j[k])}" ${list ? `list="${list}"` : ''}></label>`;
const lineHTML = (l, i) => { const sk = conceptSK(l.t); return `<div class="line"><span style="display:flex;flex-direction:column;gap:2px"><input class="in" aria-label="Položka po španielsky" placeholder="Concepto (ES)" lang="es" data-line="${i}" data-k="t" value="${esc(l.t)}">${sk ? `<span class="help" style="padding-left:4px">${esc(sk)}</span>` : ''}</span><input class="in" aria-label="Suma v eurách" inputmode="decimal" placeholder="0,00" data-line="${i}" data-k="e" value="${esc(l.e)}" style="text-align:right;align-self:start"><button class="x" data-delline="${i}" aria-label="Odstrániť položku" style="align-self:start">×</button></div>`; };
function totalsHTML(j) {
  const t = sums(j);
  return `<div><span>Práce spolu</span><span>${eur(t.sub)}</span></div>
    ${t.disc ? `<div class="disc"><span>Zľava ${t.pct} %</span><span>-${eur(t.disc)}</span></div>` : ''}
    <div><span>DPH ${num(j.iva)} %</span><span>${eur(t.tax)}</span></div>
    <div class="grand"><span>Spolu</span><span>${eur(t.total)}</span></div>`;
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
window.addEventListener('hashchange', () => { sessionStorage.setItem('mvp:nav', '1'); render(); });

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-go],[data-open],[data-act],[data-filter],[data-week],[data-iva],[data-delline],[data-delphoto]');
  if (!el) return;
  const { screen, id } = route();
  const j = id ? jobById(id) : null;
  if (el.dataset.go) return go(el.dataset.go);
  if (el.dataset.open) return go('ficha/' + el.dataset.open);
  if (el.dataset.filter) { S.filter = Number(el.dataset.filter); return render(); }
  if (el.dataset.week) { S.weekOffset = el.dataset.week === '0' ? 0 : S.weekOffset + Number(el.dataset.week); return render(); }
  if (el.dataset.iva && j) { j.iva = Number(el.dataset.iva); save(); return render(); }
  if (el.dataset.delline && j) { j.lines.splice(Number(el.dataset.delline), 1); save(); return render(); }
  if (el.dataset.delphoto && j) {
    if (!confirm('Zmazať túto fotku?')) return;
    const p = el.dataset.delphoto; j.photos = j.photos.filter((x) => x !== p); await DB.delPhoto(p); save(); return render();
  }
  const act = el.dataset.act;
  if (act) return ACTIONS[act] && ACTIONS[act](j, el);
});

document.addEventListener('input', (e) => {
  const el = e.target; const { id } = route(); const j = id ? jobById(id) : null;
  if (el.id === 'paste') { S.pasteText = el.value; return; }
  if (el.id === 'search') { S.search = el.value; const scroll = el.selectionStart; render(); const s = $('#search'); s.focus(); s.setSelectionRange(scroll, scroll); return; }
  if (el.dataset.draft && S.draft) { S.draft[el.dataset.draft] = el.value; return; }
  if (el.dataset.job && j && el.tagName !== 'SELECT' && el.type !== 'date' && el.type !== 'time') {
    j[el.dataset.job] = el.value; save();
    if (el.dataset.job === 'name' || el.dataset.job === 'zone') setHead(kindSK(j.kind), placeText(j), true);
    return;
  }
  if (el.dataset.line !== undefined && j) {
    j.lines[Number(el.dataset.line)][el.dataset.k] = el.value; save();
    $('#totals').innerHTML = totalsHTML(j); return;
  }
  if (el.dataset.set && el.type !== 'checkbox' && el.tagName !== 'SELECT' && el.type !== 'date') {
    S.settings[el.dataset.set] = el.type === 'number' ? num(el.value) : el.value; save();
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target; const { screen, id } = route(); const j = id ? jobById(id) : null;
  if (el.dataset.job && j && (el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time')) {
    j[el.dataset.job] = el.dataset.job === 'st' ? Number(el.value) : el.value;
    if (el.dataset.job === 'date' && el.value && j.st === 0) j.st = 1;
    save(); render(); return;
  }
  if (el.dataset.draft && S.draft && el.tagName === 'SELECT') { S.draft[el.dataset.draft] = el.value; return; }
  if (el.id === 'promo' && j) {
    j.promo = el.checked === promoAuto(j) ? null : el.checked; save();
    $('#totals').innerHTML = totalsHTML(j);
    $('#promoWhy').textContent = promoReason(j) + (j.promo !== null ? ' (zmenené ručne)' : '');
    return;
  }
  if (el.dataset.set) {
    const k = el.dataset.set;
    S.settings[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' || el.type === 'number' ? num(el.value) : el.value;
    save(); if (el.type === 'checkbox' || REQUIRED.some(([r]) => r === k)) render(); return;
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
  async paste() {
    try { const t = await navigator.clipboard.readText(); if (t) { S.pasteText = t; $('#paste').value = t; ACTIONS.parse(); } else toast('Nemáš nič skopírované.'); }
    catch (e) { toast('Podrž prst v políčku a vyber Vložiť.'); $('#paste').focus(); }
  },
  parse() {
    const t = ($('#paste') || {}).value || S.pasteText;
    if (!t.trim()) { toast('Najprv vlož správu od zákazníka.'); return; }
    S.pasteText = t; S.draft = parseMsg(t); render();
    const first = document.querySelector('[data-draft="name"]'); if (first) first.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  manual() { S.draft = { name: '', phone: '', zone: '', addr: '', kind: 'Otro', title: '', date: '', avail: '', found: [], msg: S.pasteText.trim() }; render(); },
  saveDraft() {
    const job = newJob(S.draft);
    S.jobs.push(job); S.draft = null; S.pasteText = ''; save();
    go('ficha/' + job.id); toast('Zákazka uložená. Keď budeš vedieť, doplň deň a čas.');
  },
  async copyReply() { try { await navigator.clipboard.writeText(S.settings.waReply); toast('Skopírované. Vlož to do WhatsApp Business.'); } catch (e) { toast('Nepodarilo sa skopírovať.'); } },
  call(j) { location.href = 'tel:' + digits(j.phone); },
  wa(j) { window.open('https://wa.me/' + waNumber(j.phone), '_blank'); },
  maps(j) { window.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent([j.addr, j.zone].filter(Boolean).join(', ')), '_blank'); },
  delete(j) {
    if (!confirm('Zmazať zákazku (' + placeText(j) + ')? Nedá sa to vrátiť.')) return;
    j.photos.forEach((p) => DB.delPhoto(p));
    S.jobs = S.jobs.filter((x) => x.id !== j.id); save(); go('trabajos'); toast('Zákazka zmazaná.');
  },
  addLine(j) { j.lines.push({ t: '', e: '' }); save(); render(); const ins = document.querySelectorAll('[data-k="t"]'); if (ins.length) ins[ins.length - 1].focus(); },
  async sharePdf(j) {
    const { blob, name } = await makePdf(j); if (!blob) return;
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: name, text: 'Presupuesto de ' + S.settings.biz }); markSent(j); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    download(blob, name); markSent(j);
    toast('PDF stiahnuté. Otvor ho v Stiahnutých súboroch a pošli cez WhatsApp.', 6000);
  },
  async downloadPdf(j) { const { blob, name } = await makePdf(j); if (blob) { download(blob, name); toast('PDF stiahnuté.'); } },
  waText(j) {
    const t = sums(j); const p = S.settings;
    if (!j.quoteNo) assignQuoteNo(j);
    const lines = j.lines.filter((l) => l.t || num(l.e)).map((l) => '• ' + (l.t || 'Concepto') + ': ' + eur(num(l.e)));
    const txt = [`Hola${j.name ? ' ' + j.name.split(' ')[0] : ''}, te paso el presupuesto nº ${j.quoteNo} de ${p.biz}:`, '', j.title, ...lines, '',
      t.disc ? `${p.promoName} (${t.pct} %): -${eur(t.disc)}` : '', `IVA ${num(j.iva)} %: ${eur(t.tax)}`, `*Total: ${eur(t.total)}*`, '',
      p.payment ? 'Pago: ' + p.payment : '', `Válido ${num(p.validity) || 30} días.`, '', p.owner].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
    window.open('https://wa.me/' + (j.phone ? waNumber(j.phone) : '') + '?text=' + encodeURIComponent(txt), '_blank');
    markSent(j);
  },
  backup, demo,
  async wipe() {
    if (!confirm('Zmazať VŠETKY zákazky, fotky a nastavenia v tomto mobile? Najprv si sprav zálohu.')) return;
    if (!confirm('Naozaj? Nedá sa to vrátiť.')) return;
    S.jobs = []; S.settings = { ...DEFAULT_SETTINGS }; await DB.clearPhotos(); await flush(); render(); toast('Údaje zmazané.');
  }
};
function markSent(j) { if (j.st < 2) { j.st = 2; save(); } }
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
    } catch (e) { toast('Fotku sa nepodarilo uložiť.'); }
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
  toast(shared ? 'Záloha hotová. Ulož ju na Drive, iCloud alebo do e-mailu.' : 'Záloha stiahnutá (' + name + '). Ulož ju na Drive alebo do e-mailu.', 6000);
}
async function restore(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'mi-vecino-perfecto' || !Array.isArray(data.jobs)) throw new Error('formato');
    if (!confirm('Údaje v tomto mobile sa nahradia zálohou z ' + skDate(String(data.savedAt).slice(0, 10)) + ' (zákazky: ' + data.jobs.length + '). Pokračovať?')) return;
    await DB.clearPhotos();
    for (const [k, d] of Object.entries(data.photos || {})) { const b = await (await fetch(d)).blob(); await DB.setPhoto(k, b); }
    S.jobs = data.jobs; S.settings = { ...DEFAULT_SETTINGS, ...data.settings }; photoURLs.clear();
    await flush(); go('hoy'); render(); toast('Záloha obnovená. Zákazky: ' + data.jobs.length + '.');
  } catch (e) { toast('Tento súbor nie je platná záloha appky.'); }
}

/* ---------- Número de presupuesto ---------- */
function assignQuoteNo(j) {
  S.settings.quoteCounter = (num(S.settings.quoteCounter) || 0) + 1;
  j.quoteNo = new Date().getFullYear() + '-' + String(S.settings.quoteCounter).padStart(3, '0');
  j.quoteDate = todayISO(); save();
}

/* ---------- PDF ---------- */
async function makePdf(j) {
  if (!window.jspdf) { toast('Generátor PDF sa nenačítal. Zavri a znova otvor appku.'); return {}; }
  if (!j.lines.some((l) => num(l.e))) { toast('Pred vytvorením PDF zadaj aspoň jednu sumu.'); return {}; }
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

/* ---------- Ejemplos ---------- */
function demo() {
  if (S.jobs.length && !confirm('Pridá sa 6 ukážkových zákaziek k tým, čo už máš. Pokračovať?')) return;
  const d = (n) => iso(addDays(new Date(), n));
  const L = (arr) => arr.map(([t, e]) => ({ t, e: String(e) }));
  const base = { email: '', msg: '', photos: [], quoteNo: '', quoteDate: '', quoteNotes: '', promo: null, iva: 21, createdAt: todayISO(), bookedOn: todayISO() };
  const ex = [
    { name: 'Carmen Ruiz (ukážka)', zone: 'Pozuelo de Alarcón', addr: 'Calle del Olmo 12', phone: '600 000 011', kind: 'Pladur', title: 'Tabique de pladur para despacho', st: 4, date: d(0), h: '09:00', notes: 'Druhý deň. Chýbajú špáry a dokončenie.', lines: L([['Placas y perfiles', 180], ['Mano de obra, 2 días', 360], ['Remates y pintura', 60]]) },
    { name: 'Javier Molina (ukážka)', zone: 'Las Rozas', addr: 'Avenida del Pinar 4', phone: '600 000 012', kind: 'Fontanería', title: 'Cambiar grifo de cocina', st: 3, date: d(0), h: '16:00', notes: 'Vziať flexi hadice 40 cm.', lines: L([['Grifo y latiguillos', 75], ['Mano de obra', 60]]) },
    { name: 'Lucía Ortega (ukážka)', zone: 'Boadilla del Monte', addr: 'Calle de la Encina 8', phone: '600 000 013', kind: 'Impermeabilización', title: 'Humedad en la terraza', st: 1, date: d(1), h: '18:00', notes: 'Fľak pri odtoku. Majú psa.', lines: L([['Limpieza y preparación', 90], ['Lámina impermeable', 210], ['Mano de obra', 300]]) },
    { name: 'Andrés Gil (ukážka)', zone: 'Majadahonda', addr: 'Calle del Roble 21', phone: '600 000 015', kind: 'Suelos', title: 'Suelo laminado en dos dormitorios', st: 2, date: '2027-01-18', h: '09:00', notes: '28 m². Čaká na potvrdenie farby.', lines: L([['Laminado y base', 420], ['Mano de obra', 480]]) },
    { name: 'Teresa Blanco (ukážka)', zone: 'Aravaca', addr: 'Calle del Tilo 3', phone: '600 000 016', kind: 'Electricidad', title: 'Enchufes y lámparas del salón', st: 5, date: d(-2), h: '10:00', notes: 'Platí cez Bizum.', lines: L([['Mecanismos', 45], ['Mano de obra', 120]]) },
    { name: 'Pablo Serrano (ukážka)', zone: 'Pozuelo de Alarcón', addr: 'Calle del Fresno 17', phone: '600 000 017', kind: 'Carpintería', title: 'Puerta que roza y dos estanterías', st: 0, date: '', h: '', notes: 'Sadrokartónová stena, vziať hmoždinky.', lines: L([['Material', 40], ['Mano de obra', 110]]) }
  ];
  ex.forEach((x) => S.jobs.push({ ...base, ...x, id: uid() }));
  save(); go('hoy'); render(); toast('Ukážky nahrané. Zmaž ich jednotlivo alebo cez "Zmazať všetky údaje".');
}

/* ---------- Arranque ---------- */
async function start() {
  await DB.open();
  try {
    const [jobs, settings] = await Promise.all([DB.get('jobs'), DB.get('settings')]);
    if (Array.isArray(jobs)) S.jobs = jobs;
    if (settings) S.settings = { ...DEFAULT_SETTINGS, ...settings };
  } catch (e) { /* primer arranque */ }
  /* Texto compartido desde WhatsApp (Android: Compartir > Mi Vecino) */
  const qs = new URLSearchParams(location.search);
  const shared = [qs.get('title'), qs.get('text'), qs.get('url')].filter(Boolean).join('\n');
  if (shared) {
    S.pasteText = shared; S.draft = parseMsg(shared);
    history.replaceState(null, '', location.pathname + '#nuevo');
  }
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const hadSW = !!navigator.serviceWorker.controller;
    /* Cuando se publica una versión nueva, recarga una vez para mostrarla */
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !window.__reloaded) { window.__reloaded = true; flush().then(() => location.reload()); } });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
start();
