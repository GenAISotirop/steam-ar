import { LESSONS, LETTERS } from './lessons.js';
import { MODELS, SOURCES, httpsUrl } from './models.js';
import { thumbnails, DICT, lessonHash, stagesOf } from './ar-steam.js';
import { search, museumThumb, museumTurn, TOPICS, ELSEWHERE, english } from './search.js';
import { TRIGGERS, ACTIONS, cleanEvents } from './events.js';

const $ = i => document.getElementById(i), ar = $('ar'), F = ['title', 'model', 'text', 'q', 'why', 'url'], FLAT = ['text', 'web', 'video'];
// cur = το μάθημα, S = το στάδιο που επεξεργάζεται η φόρμα
let L = structuredClone(LESSONS), cur = L[0], S = cur, si = 0, thumbs = {};

/* αποθήκευση στον browser (IndexedDB, γιατί τα GLB είναι μεγάλα) */
const db = new Promise((ok, no) => { const r = indexedDB.open('steam-ar', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(() => null);
const load = async k => { const d = await db; return d && new Promise(ok => { const r = d.transaction('s').objectStore('s').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };
const put = async (k, v) => { const d = await db; return !!d && new Promise(y => { try { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(v, k); t.oncomplete = () => y(true); t.onerror = t.onabort = () => y(false); } catch { y(false); } }); };
const save = async () => { $('st').textContent = await put('lessons', L) ? 'Αποθηκεύτηκε' : 'Ο browser δεν επιτρέπει αποθήκευση. Κατέβασε την εφαρμογή για να μη χαθούν οι αλλαγές.'; };
let Q = []; // τα QR που έχουν βγει: { title, card, url, at }

const dict = self.AR ? new self.AR.Dictionary(DICT) : null, svg = n => dict ? dict.generateSVG(n) : '';
for (const [k, v] of Object.entries(LETTERS)) $('f-letter').add(new Option(v, k));
for (const [k, v] of Object.entries(MODELS)) $('f-model').add(new Option(v[0], k));
$('ans').innerHTML = [0, 1, 2].map(i => `<div class="an"><input type="radio" name="r" id="r${i}" aria-label="Σωστή η απάντηση ${i + 1}"><input id="a${i}" maxlength="120" aria-label="Απάντηση ${i + 1}"></div>`).join('');

function list() {
  mine();
  $('list').replaceChildren(...L.map(l => {
    const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); s.textContent = l.title || 'Χωρίς τίτλο';
    if (thumbs[l.id]) i.style.backgroundImage = `url(${thumbs[l.id]})`; b.setAttribute('aria-pressed', l === cur); b.append(i, s); b.onclick = () => go(l); return b;
  }));
  $('cards').replaceChildren(...L.map(l => { const b = document.createElement('button'), s = document.createElement('span'); b.innerHTML = svg(l.card); s.textContent = `${l.card}. ${l.title}`; b.append(s); b.onclick = () => { $('big').innerHTML = svg(l.card); $('bt').textContent = s.textContent; $('dlg').showModal(); }; return b; }));
  const n = Math.ceil(L.length / 4); $('pages').replaceChildren(...Array.from({ length: n }, (_, p) => { const b = document.createElement('button'); b.className = 'b'; b.textContent = `Λήψη σελίδας A4, ${p + 1} από ${n}`; b.onclick = () => page(p); return b; }));
}
function fill() {
  for (const k of F) $('f-' + k).value = S[k] ?? ''; $('f-letter').value = cur.letter; [0, 1, 2].forEach(i => { $('a' + i).value = S.a[i] ?? ''; $('r' + i).checked = S.right === i; }); $('del').disabled = L.length < 2; shape();
  const A = stagesOf(cur);
  const add = document.createElement('button'); add.className = 'b hot'; add.textContent = 'Νέο στάδιο'; add.disabled = A.length >= 12;
  add.onclick = () => { (cur.more ??= []).push({ model: 'text', title: 'Στάδιο ' + (A.length + 1), text: '', q: '', a: ['', '', ''], right: 0, why: '', url: '', ev: [] }); stage(A.length); save(); $('f-title').focus(); };
  $('stages').replaceChildren(...A.map((x, i) => { const b = document.createElement('button'); b.className = 'b'; b.setAttribute('aria-pressed', i === si); b.onclick = () => stage(i); return b; }), add); names();
  $('s-tools').hidden = !si; $('s-up').disabled = si < 2; $('s-down').disabled = si === A.length - 1; $('n-title').textContent = si ? 'Τίτλος σταδίου' : 'Τίτλος μαθήματος';
}
const kind = m => ({ text: 'κείμενο', web: 'ιστοσελίδα', video: 'βίντεο' })[m] ?? '3D';
function names() { stagesOf(cur).forEach((x, i) => { $('stages').children[i].textContent = `${i + 1}. ${i ? x.title || 'Χωρίς τίτλο' : 'Αρχή'} (${kind(x.model)})`; }); }
function shape() { const flat = FLAT.includes(S.model); $('w-url').hidden = !['web', 'video'].includes(S.model); $('w-glb').hidden = $('w-find').hidden = flat; $('w-letter').hidden = si > 0; $('w-turn').hidden = !['gallery', 'custom'].includes(S.model); }
function stage(i) { si = i; S = stagesOf(cur)[i]; fill(); results(); events(); ar.open(cur.id, i); }
const shift = d => { const M = cur.more, i = si - 1;[M[i], M[i + d]] = [M[i + d], M[i]]; stage(si + d); save(); };
function go(l, quiet) { cur = S = l; si = 0; list(); fill(); results(); events(); if (!quiet) ar.open(l.id); }
async function thumb(l) { Object.assign(thumbs, await thumbnails([l])); list(); }

let tm; $('f').addEventListener('submit', e => e.preventDefault());
$('f').addEventListener('input', e => {
  if (['f-glb', 'g-find'].includes(e.target.id) || e.target.closest('#evs')) return; const was = S.model;
  for (const k of F) S[k] = $('f-' + k).value; cur.letter = $('f-letter').value; S.a = [0, 1, 2].map(i => $('a' + i).value); S.right = Math.max(0, [0, 1, 2].findIndex(i => $('r' + i).checked));
  if (S.model === 'custom' && !S.glb || S.model === 'gallery' && !S.src) { const own = S.model === 'custom'; S.model = was; $('w-glb').hidden = $('w-find').hidden = false; $('st').textContent = own ? 'Διάλεξε αρχείο GLB στο διπλανό πεδίο.' : 'Κάνε αναζήτηση και διάλεξε μοντέλο.'; $(own ? 'f-glb' : 'g-find').focus(); return; }
  shape(); if (['web', 'video'].includes(S.model) && $('f-url').value && !httpsUrl($('f-url').value)) $('st').textContent = 'Η διεύθυνση πρέπει να ξεκινά με https://';
  const l = cur, i = si, th = !si && (was !== S.model || FLAT.includes(S.model)); clearTimeout(tm); tm = setTimeout(() => { list(); if (l === cur && i === si) { ar.open(l.id, i); names(); } if (th) thumb(l); save(); }, 400);
});
$('f-glb').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 15e6) { $('st').textContent = 'Το αρχείο ξεπερνά τα 15 MB.'; return; }
  const l = S, c = cur, i = si, u = await new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(f); }); if (!atob(u.split(',')[1].slice(0, 8)).startsWith('glTF')) { $('st').textContent = 'Το αρχείο δεν είναι GLB.'; return; }
  l.glb = u.split(',')[1]; l.model = 'custom'; if (l === S) { fill(); ar.open(c.id, i); } if (!i) thumb(c); save();
});
/* δωρεάν μοντέλα */
let hits = [], next = null, gq = 0, source = 'icosa';
const KIND = { icosa: 'απλά μοντέλα', si: 'εκθέματα μουσείου', nasa: 'διάστημα' };
function sources() { $('g-src').replaceChildren(...Object.keys(SOURCES).map(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = `${SOURCES[k][0]}: ${KIND[k]}`; b.setAttribute('aria-pressed', k === source); b.onclick = () => { source = k; sources(); find(); }; return b; })); }
sources();
function others() {
  const q = english($('g-find').value.trim()); $('g-else').replaceChildren('Ακόμη περισσότερα δωρεάν μοντέλα: ', ...ELSEWHERE.flatMap(([n, u], i) => { const a = document.createElement('a'); a.href = u(q); a.target = '_blank'; a.rel = 'noopener'; a.textContent = n; return i ? [' και ', a] : [a]; }), '. Κατέβασε το μοντέλο σε μορφή GLB και βάλ’ το στο «Δικό μου αρχείο GLB». Το Sketchfab ζητά δωρεάν λογαριασμό.');
}
others();
function results() {
  $('g-res').replaceChildren(...hits.map(h => {
    const b = document.createElement('button'), i = document.createElement('img'), n = document.createElement('span'), a = document.createElement('small'); b.type = 'button'; i.src = h.thumb; i.alt = ''; i.loading = 'lazy'; if (h.doc) i.onerror = () => { i.onerror = null; museumThumb(h.doc).then(u => { if (u) i.src = h.thumb = u; }, () => { }); }; n.textContent = h.src.n; a.textContent = `${h.src.by}, ${h.src.li}`;
    b.setAttribute('aria-pressed', S.model === 'gallery' && S.src?.id === h.src.id); b.append(i, n, a);
    b.onclick = async () => { const at = S; if (h.doc && !h.src.r) { $('g-st').textContent = 'Ετοιμάζω το έκθεμα…'; const r = await museumTurn(h.doc).catch(() => null); if (r) h.src.r = r; $('g-st').textContent = ''; if (at !== S) return; } S.src = h.src; S.model = 'gallery'; fill(); results(); ar.open(cur.id, si); if (!si) thumb(cur); save(); ar.scrollIntoView({ block: 'start' }); }; return b;
  })); $('g-more').hidden = !next;
}
async function find(more) {
  const q = $('g-find').value.trim(), n = ++gq; others(); if (!q) return; if (!more) { hits = []; next = null; results(); } $('g-st').textContent = 'Αναζήτηση…';
  try {
    if (self.claude?.use) throw 0; const r = await search(q, more ? next : null, source); if (n !== gq) return; hits = hits.concat(r.hits); next = r.next; results();
    $('g-st').textContent = hits.length ? `Αποτελέσματα για «${r.en}». Πάτησε ένα για να μπει στο «${S.title}».` : r.known ? next ? 'Δεν βρέθηκε κάτι εδώ. Πάτησε «Περισσότερα».' : `Δεν βρέθηκαν μοντέλα για «${r.en}». Δοκίμασε την άλλη πηγή.` : 'Δεν ξέρω αυτή τη λέξη στα αγγλικά. Γράψε την στα αγγλικά, γιατί έτσι είναι τα ονόματα των μοντέλων.';
  } catch { if (n === gq) $('g-st').textContent = self.claude?.use ? 'Η αναζήτηση δεν λειτουργεί μέσα στο Claude. Άνοιξε τη σελίδα στο GitHub: ' + BASE + 'studio/' : 'Η βιβλιοθήκη δεν απαντά. Δοκίμασε ξανά σε λίγο.'; }
}
$('g-go').onclick = () => find(); $('g-more').onclick = () => find(true); $('g-find').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); find(); } });
$('g-chips').replaceChildren(...TOPICS.map(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = t; b.onclick = () => { $('g-find').value = t; find(); }; return b; }));

// Στροφή 90° γύρω από τον άξονα x ή z, ως τετραδόνιο [x, y, z, w]
const turn = ax => () => {
  const o = S.model === 'gallery' ? S.src = { ...S.src } : S, [x, y, z, w] = o.r ?? [0, 0, 0, 1], c = Math.SQRT1_2;
  o.r = (ax === 'x' ? [w + x, y - z, z + y, w - x] : [x - y, y + x, z + w, w - z]).map(v => +(v * c).toFixed(3)); ar.open(cur.id, si); if (!si) thumb(cur); save();
};
$('t-x').onclick = turn('x'); $('t-z').onclick = turn('z');

/* events */
function field(kind, v, set, label) {
  if (!kind) return document.createElement('span');
  let i; if (kind === 'part') { i = document.createElement('select'); const P = [...new Set((ar.base === cur && ar.stage === si ? ar.m?.parts ?? [] : []).map(p => p.name))]; if (v && !P.includes(v)) P.unshift(v); if (!P.length) i.add(new Option('Το μοντέλο δεν έχει μέρη', '')); P.forEach(n => i.add(new Option(n, n))); i.value = v || P[0] || ''; if (!v && P[0]) set(P[0]); }
  else { i = document.createElement('input'); if (Array.isArray(kind)) { i.type = 'number';[i.min, i.max, , i.step] = kind; i.inputMode = 'decimal'; } else { i.maxLength = 300; i.placeholder = 'Κείμενο'; } i.value = v ?? ''; }
  i.setAttribute('aria-label', label); i.oninput = () => { set(Array.isArray(kind) ? (i.value === '' ? kind[2] : +i.value) : i.value); keep(); }; return i;
}
let em; const keep = () => { clearTimeout(em); em = setTimeout(save, 350); };
const first = k => Array.isArray(k) ? k[2] : k ? '' : null;
function pickOne(all, val, change, label) { const s = document.createElement('select'); for (const [k, v] of Object.entries(all)) s.add(new Option(v[0], k)); s.value = val; s.setAttribute('aria-label', label); s.className = 't'; s.onchange = () => change(s.value); return s; }
const key = (t, label, f, off) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.textContent = t; b.setAttribute('aria-label', label); b.disabled = !!off; b.onclick = f; return b; };
function events() {
  const E = S.ev ??= [], redo = () => { events(); keep(); };
  $('evs').replaceChildren(...E.map((e, n) => {
    const box = document.createElement('div'), top = document.createElement('div'), ol = document.createElement('ol'), foot = document.createElement('div'), h = document.createElement('b'); box.className = 'ev'; top.className = 'ln'; foot.className = 'row'; h.textContent = 'Όταν';
    top.append(pickOne(TRIGGERS, e.w, v => { e.w = v; e.v = first(TRIGGERS[v][1]); redo(); }, 'Trigger'), field(TRIGGERS[e.w][1], e.v, v => e.v = v, 'Τιμή trigger'), key('×', 'Διαγραφή event', () => { E.splice(n, 1); redo(); }));
    ol.append(...e.d.map((a, i) => {
      const li = document.createElement('li'), ks = document.createElement('span'), move = d => { [e.d[i], e.d[i + d]] = [e.d[i + d], e.d[i]]; redo(); }; li.className = 'ln'; ks.className = 'ks';
      ks.append(key('↑', 'Πιο πάνω', () => move(-1), !i), key('↓', 'Πιο κάτω', () => move(1), i === e.d.length - 1), key('×', 'Διαγραφή ενέργειας', () => { e.d.splice(i, 1); redo(); }));
      li.append(pickOne(ACTIONS, a[0], v => { a[0] = v; a[1] = first(ACTIONS[v][1]); redo(); }, `Ενέργεια ${i + 1}`), field(ACTIONS[a[0]][1], a[1], v => a[1] = v, `Τιμή ενέργειας ${i + 1}`), ks); return li;
    }));
    const add = document.createElement('button'), go = document.createElement('button'); add.type = go.type = 'button'; add.className = 'b'; go.className = 'b hot'; add.textContent = 'Προσθήκη ενέργειας'; go.textContent = 'Δοκιμή';
    add.disabled = e.d.length >= 12; add.onclick = () => { e.d.push(['say', '']); redo(); $('evs').children[n].querySelector('li:last-child input')?.focus(); }; go.onclick = () => { ar.scrollIntoView({ block: 'start' }); ar.play(cleanEvents([e])[0]); };
    foot.append(add, go); box.append(h, top, ol, foot); return box;
  })); $('e-new').disabled = E.length >= 12;
}
$('e-new').onclick = () => { S.ev.push({ w: 'tap', v: null, d: [['say', 'Γεια σας!'], ['spin', 1]] }); events(); keep(); };

/* QR: το link περιέχει όλο το μάθημα, οπότε δεν χρειάζεται διακομιστής */
const BASE = /\/studio\/(index\.html)?$/.test(location.pathname) && location.protocol === 'https:' ? new URL('../', location.href.split('#')[0]).href : 'https://genaisotirop.github.io/steam-ar/';
let code = null;
$('qr').onclick = async () => {
  const l = cur, h = await lessonHash(l); if (!h) return showQR({ title: l.title });
  const q = { title: l.title, card: l.card, url: BASE + h, at: Date.now() };
  if (await showQR(q)) { Q = [q, ...Q.filter(x => x.url !== q.url)]; mine(); put('qrs', Q); }
};
async function showQR(rec) {
  let ok = false; const { title, card, url } = rec; $('qt').textContent = title; code = null; $('qb').replaceChildren(); $('qs').hidden = $('qc').hidden = !url;
  if (!url) $('qm').textContent = 'Το μάθημα έχει δικό σου αρχείο GLB, που υπάρχει μόνο σε αυτή τη συσκευή. Διάλεξε δωρεάν μοντέλο από την αναζήτηση ή κατέβασε την εφαρμογή μαθητών και ανέβασέ την.';
  else try {
    const { default: qrcode } = await import('qrcode-generator'), q = qrcode(0, 'L'); q.addData(url, 'Byte'); q.make(); code = { l: rec, url, q, n: q.getModuleCount() };
    const c = document.createElement('canvas'); drawQR(c.getContext('2d'), code, 0, 0, 0, c); c.style.cssText = 'width:min(100%,60vh);image-rendering:pixelated'; $('qb').append(c); ok = true;
    $('qm').textContent = url.length > 1300 ? 'Το QR είναι πολύ πυκνό και ίσως δεν σκανάρεται. Συντόμευσε κείμενα ή στείλε το link. Για μεγάλα μαθήματα, κατέβασε την εφαρμογή μαθητών και ανέβασέ την.' : `Ο μαθητής το σκανάρει με την κάμερα του κινητού, ανοίγει το μάθημα και μετά σημαδεύει την κάρτα ${card}. Αν αλλάξεις το μάθημα, βγάλε νέο QR.`;
  } catch { $('qm').textContent = 'Το QR δεν δημιουργήθηκε. Έλεγξε τη σύνδεση ή συντόμευσε τα κείμενα.'; $('qs').hidden = $('qc').hidden = true; }
  $('qd').showModal(); return ok;
}
// Χωρίς canvas c σχεδιάζει σε πλάτος w. Με c προσαρμόζει τον καμβά, 8 pixel ανά τετραγωνάκι.
function drawQR(x, { q, n }, X, Y, w, c) {
  const s = c ? 8 : Math.floor(w / (n + 8)); if (c) c.width = c.height = s * (n + 8); x.fillStyle = '#fff'; x.fillRect(X, Y, s * (n + 8), s * (n + 8)); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(X + (k + 4) * s, Y + (r + 4) * s, s, s); return s * (n + 8);
}
$('qx').onclick = () => $('qd').close();
$('qc').onclick = async () => { try { await navigator.clipboard.writeText(code.url); $('qm').textContent = 'Το link αντιγράφηκε.'; } catch { $('qm').textContent = code.url; } };
$('qs').onclick = () => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), l = code.l; c.width = 1240; c.height = 1754; x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 1754);
  const text = (t, y, font, h) => { x.fillStyle = '#141a3a'; x.font = font + ' Commissioner,sans-serif'; let s = ''; for (const w of t.split(' ')) { if (s && x.measureText(s + ' ' + w).width > 1080) { x.fillText(s, 80, y); y += h; s = w; } else s = s ? s + ' ' + w : w; } x.fillText(s, 80, y); return y + h; };
  let y = text(l.title, 130, '700 56px', 64); y = text('1. Σκάναρε το QR με την κάμερα του κινητού και άνοιξε το μάθημα.', y + 16, '400 32px', 42);
  const w = Math.floor(700 / (code.n + 8)) * (code.n + 8); drawQR(x, code, (1240 - w) / 2, y - 20, 700);
  y = text('2. Πάτησε «Άνοιγμα κάμερας» και σημάδεψε την κάρτα.', y + w + 30, '400 32px', 42); marker(x, l.card, 380, y + 40, 60);
  c.toBlob(b => give(`mathima-${l.card}.png`, b), 'image/png');
};

const freeCard = () => { let n = 1; while (L.some(l => l.card === n)) n++; return n; };
const add = l => { L.push(l); ar.lessons = L; go(l); thumb(l); save(); $('f-title').focus(); };
$('new').onclick = () => add({ id: 'm' + Date.now(), card: freeCard(), letter: 'S', model: 'molecule', title: 'Νέο μάθημα', text: '', q: '', a: ['', '', ''], right: 0, why: '', url: '', ev: [], more: [] });
$('dup').onclick = () => add({ ...structuredClone(cur), id: 'm' + Date.now(), card: freeCard(), title: cur.title + ' (αντίγραφο)' });
let back = null, tt; // μία διαγραφή τη φορά μπορεί να αναιρεθεί
function toast(text, undo) { back = undo; $('toast').querySelector('span').textContent = text; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 12000); }
$('t-undo').onclick = () => { $('toast').hidden = true; back?.(); back = null; };
function dropLesson(l) {
  if (L.length < 2) return; const i = L.indexOf(l); L.splice(i, 1); if (l === cur) { go(L[Math.max(0, i - 1)], true); ar.lessons = L; ar.open(cur.id); } else { ar.lessons = L; ar.open(cur.id, si); list(); } save();
  toast(`Διαγράφηκε το μάθημα «${l.title}».`, () => { if (L.some(x => x.card === l.card)) l.card = freeCard(); L.splice(i, 0, l); ar.lessons = L; go(l); save(); });
}
function dropQR(q) { const i = Q.indexOf(q); Q.splice(i, 1); mine(); put('qrs', Q); toast(`Διαγράφηκε το QR «${q.title}».`, () => { Q.splice(i, 0, q); mine(); put('qrs', Q); }); }
function mine() {
  const row = (title, sub, ...B) => { const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'); b.textContent = title || 'Χωρίς τίτλο'; s.textContent = sub; d.append(b, s); li.append(d, ...B.map(([t, label, f, off]) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'b'; x.textContent = t; x.setAttribute('aria-label', label); x.disabled = !!off; x.onclick = f; return x; })); return li; };
  $('m-l').replaceChildren(...L.map(l => { const n = stagesOf(l).length; return row(l.title, `Κάρτα ${l.card}, ${n === 1 ? '1 στάδιο' : n + ' στάδια'}`, ['Άνοιγμα', `Άνοιγμα μαθήματος ${l.title}`, () => { go(l); ar.scrollIntoView({ block: 'start' }); }], ['Διαγραφή', `Διαγραφή μαθήματος ${l.title}`, () => dropLesson(l), L.length < 2]); }));
  $('m-def').hidden = LESSONS.every(d => L.some(l => l.id === d.id));
  const none = document.createElement('li'); none.textContent = 'Δεν έχεις βγάλει QR ακόμη. Διάλεξε μάθημα και πάτησε «QR για μαθητές».';
  $('m-q').replaceChildren(...Q.length ? Q.map(q => row(q.title, `Κάρτα ${q.card}, ${new Date(q.at).toLocaleString('el-GR', { dateStyle: 'medium', timeStyle: 'short' })}`, ['Άνοιγμα', `Άνοιγμα QR ${q.title}`, () => showQR(q)], ['Διαγραφή', `Διαγραφή QR ${q.title}`, () => dropQR(q)])) : [none]);
}
$('del').onclick = () => dropLesson(cur);
$('m-def').onclick = () => { for (const d of LESSONS) if (!L.some(l => l.id === d.id)) { const l = structuredClone(d); if (L.some(x => x.card === l.card)) l.card = freeCard(); L.push(l); thumb(l); } ar.lessons = L; ar.open(cur.id, si); list(); save(); };
ar.addEventListener('lessonchange', e => { if (e.detail !== cur) go(e.detail, true); else if (ar.stage !== si) { si = ar.stage; S = stagesOf(cur)[si]; fill(); results(); events(); } else if (!$('evs').contains(document.activeElement)) events(); });
$('s-up').onclick = () => shift(-1); $('s-down').onclick = () => shift(1); $('s-del').onclick = () => { cur.more.splice(si - 1, 1); stage(si - 1); save(); };
$('dx').onclick = () => $('dlg').close();

/* λήψεις: μέσα στο claude.ai με το downloads, αλλού με απλό link */
let dl = null; self.claude?.use?.('downloads').then(d => dl = d, () => { });
async function give(filename, data) {
  try { if (self.claude?.use) { dl ??= await self.claude.use('downloads'); if (!dl) throw 0; await dl.save({ filename, data }); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } return true; }
  catch { $('es').textContent = $('st').textContent = 'Η λήψη δεν ολοκληρώθηκε σε αυτόν τον browser.'; return false; }
}
function marker(x, card, x0, y0, n) {
  const m = dict.codeList[card]; x.fillStyle = '#000'; x.fillRect(x0, y0, n * 8, n * 8); x.fillStyle = '#fff';
  for (let k = 0; k < 36; k++) if (m[k] === '1') x.fillRect(x0 + (k % 6 + 1) * n, y0 + ((k / 6 | 0) + 1) * n, n, n);
}
function page(p) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), n = 58; c.width = 1240; c.height = 1754; x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 1754);
  L.slice(p * 4, p * 4 + 4).forEach((l, i) => {
    const X = i % 2 * 620, Y = (i >> 1) * 877, x0 = X + 78, y0 = Y + 110; x.strokeStyle = '#c4c8d8'; x.strokeRect(X + 12, Y + 12, 596, 853);
    marker(x, l.card, x0, y0, n);
    x.fillStyle = '#141a3a'; x.font = '700 34px Commissioner,sans-serif'; const w = (l.title || '').split(' '); let s = '', y = Y + 690; for (const q of w) { if (s && x.measureText(s + ' ' + q).width > 480) { x.fillText(s, x0, y); y += 42; s = q; } else s = s ? s + ' ' + q : q; } x.fillText(s, x0, y);
    x.font = '400 26px Commissioner,sans-serif'; x.fillText(`${LETTERS[l.letter]}, κάρτα ${l.card}`, x0, y + 46);
  });
  c.toBlob(b => give(`kartes-ar-${p + 1}.png`, b), 'image/png');
}
export async function studentApp(lessons) {
  const src = (await Promise.all(['models.js', 'lessons.js', 'events.js', 'ar-steam.js'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.text(); })))).join('\n').replace(/^import .*$/gm, '').replace(/^export (?=const|class|async|function)/gm, '').replace(/<\/script/gi, '<\\/script');
  const js = 'https://cdn.jsdelivr.net/npm/', S = 'script';
  return `<!DOCTYPE html>
<html lang="el"><head><meta charset="utf-8"><title>Μαθήματα STEAM AR</title><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;600;750&display=swap">
<style>body{margin:0;background:#fff;color:#141a3a;font:16px/1.5 Commissioner,system-ui,sans-serif}[hidden]{display:none!important}nav{display:flex;gap:8px;overflow-x:auto;padding:12px 16px}nav button{flex:none;min-height:44px;padding:8px 16px;border:0;border-radius:8px;background:#fff3c2;color:inherit;font:600 16px Commissioner,system-ui,sans-serif;cursor:pointer}nav button[aria-pressed=true]{background:#ffd23f}</style>
<${S} type="importmap">{"imports":{"three":"${js}three@0.180.0/build/three.module.min.js","three/addons/":"${js}three@0.180.0/examples/jsm/"}}</${S}>
<${S} src="${js}js-aruco2@2.0.0/src/cv.js"></${S}><${S} src="${js}js-aruco2@2.0.0/src/aruco.js"></${S}></head>
<body><nav aria-label="Μαθήματα"></nav><ar-steam></ar-steam>
<${S} type="application/json" id="data">${JSON.stringify(lessons).replace(/</g, '\\u003c')}</${S}>
<${S} type="module">
import * as THREE from 'three';
${src}
const all = JSON.parse(document.getElementById('data').textContent), nav = document.querySelector('nav'), p = document.querySelector('ar-steam');
all.forEach(l => { const b = document.createElement('button'); b.textContent = l.title; b.onclick = () => p.open(l.id); nav.append(b); });
p.addEventListener('lessonchange', e => [...nav.children].forEach((b, i) => b.setAttribute('aria-pressed', all[i].id === e.detail.id)));
const want = async () => { let one = null; try { one = await lessonFrom(location.hash); } catch { } if (one) { nav.hidden = true; p.lessons = [one]; return; } const h = decodeURIComponent(location.hash.slice(1)); if (all.some(l => l.id === h)) { if (p.lessons !== all) { p.lessons = all; nav.hidden = false; } p.open(h); } };
if (!/^#[zj]=/.test(location.hash)) p.lessons = all; await want(); if (!p.lessons.length) p.lessons = all; addEventListener('hashchange', want);
</${S}></body></html>`;
}
$('exp').onclick = async () => { $('es').textContent = 'Ετοιμάζεται…'; try { if (await give('steam-ar.html', new Blob([await studentApp(L)], { type: 'text/html' }))) $('es').textContent = 'Έτοιμο: steam-ar.html'; } catch { $('es').textContent = 'Δεν φορτώθηκαν τα αρχεία της εφαρμογής. Δοκίμασε ξανά.'; } };
const snippet = () => `<iframe src="${BASE}"\n  allow="camera; fullscreen" title="Μαθήματα AR"\n  style="width:100%;height:900px;border:0"></iframe>\n\n<!-- Για ένα μάθημα, πρόσθεσε το όνομά του: ${BASE}#gears -->`;
$('code').textContent = snippet();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(snippet()); $('es').textContent = 'Αντιγράφηκε'; } catch { getSelection().selectAllChildren($('code')); $('es').textContent = 'Επιλέχθηκε. Πάτησε αντιγραφή.'; } };

Q = await load('qrs') ?? [];
const old = await load('lessons'); if (Array.isArray(old) && old.length) L = old;
ar.lessons = L; go(L[0], true); thumbs = await thumbnails(L); list();
