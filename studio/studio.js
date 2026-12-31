import { LESSONS, LETTERS } from './lessons.js';
import { MODELS } from './models.js';
import { thumbnails, DICT } from './ar-steam.js';

const $ = i => document.getElementById(i), ar = $('ar'), F = ['title', 'letter', 'model', 'text', 'q', 'why'];
let L = structuredClone(LESSONS), cur = L[0], thumbs = {}, gone = null;

/* αποθήκευση στον browser (IndexedDB, γιατί τα GLB είναι μεγάλα) */
const db = new Promise((ok, no) => { const r = indexedDB.open('steam-ar', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(() => null);
const load = async () => { const d = await db; return d && new Promise(ok => { const r = d.transaction('s').objectStore('s').get('lessons'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };
const save = async () => { const d = await db; let ok = false; if (d) ok = await new Promise(y => { try { const t = d.transaction('s', 'readwrite'); t.objectStore('s').put(L, 'lessons'); t.oncomplete = () => y(true); t.onerror = t.onabort = () => y(false); } catch { y(false); } }); $('st').textContent = ok ? 'Αποθηκεύτηκε' : 'Ο browser δεν επιτρέπει αποθήκευση. Κατέβασε την εφαρμογή για να μη χαθούν οι αλλαγές.'; };

const dict = self.AR ? new self.AR.Dictionary(DICT) : null, svg = n => dict ? dict.generateSVG(n) : '';
for (const [k, v] of Object.entries(LETTERS)) $('f-letter').add(new Option(v, k));
for (const [k, v] of Object.entries(MODELS)) $('f-model').add(new Option(v[0], k));
$('ans').innerHTML = [0, 1, 2].map(i => `<div class="an"><input type="radio" name="r" id="r${i}" aria-label="Σωστή η απάντηση ${i + 1}"><input id="a${i}" maxlength="120" aria-label="Απάντηση ${i + 1}"></div>`).join('');

function list() {
  $('list').replaceChildren(...L.map(l => {
    const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'); s.textContent = l.title || 'Χωρίς τίτλο';
    if (thumbs[l.id]) i.style.backgroundImage = `url(${thumbs[l.id]})`; b.setAttribute('aria-pressed', l === cur); b.append(i, s); b.onclick = () => go(l); return b;
  }));
  $('cards').replaceChildren(...L.map(l => { const b = document.createElement('button'), s = document.createElement('span'); b.innerHTML = svg(l.card); s.textContent = `${l.card}. ${l.title}`; b.append(s); b.onclick = () => { $('big').innerHTML = svg(l.card); $('bt').textContent = s.textContent; $('dlg').showModal(); }; return b; }));
  const n = Math.ceil(L.length / 4); $('pages').replaceChildren(...Array.from({ length: n }, (_, p) => { const b = document.createElement('button'); b.className = 'b'; b.textContent = `Λήψη σελίδας A4, ${p + 1} από ${n}`; b.onclick = () => page(p); return b; }));
}
function fill() { for (const k of F) $('f-' + k).value = cur[k] ?? ''; [0, 1, 2].forEach(i => { $('a' + i).value = cur.a[i] ?? ''; $('r' + i).checked = cur.right === i; }); $('del').disabled = L.length < 2; }
function go(l, quiet) { cur = l; list(); fill(); if (!quiet) ar.open(l.id); }
async function thumb(l) { Object.assign(thumbs, await thumbnails([l])); list(); }

let tm; $('f').addEventListener('submit', e => e.preventDefault());
$('f').addEventListener('input', e => {
  if (e.target.id === 'f-glb') return; const was = cur.model;
  for (const k of F) cur[k] = $('f-' + k).value; cur.a = [0, 1, 2].map(i => $('a' + i).value); cur.right = Math.max(0, [0, 1, 2].findIndex(i => $('r' + i).checked));
  if (cur.model === 'custom' && !cur.glb) { cur.model = was; $('st').textContent = 'Διάλεξε αρχείο GLB στο διπλανό πεδίο.'; $('f-glb').focus(); return; }
  if (was !== cur.model) thumb(cur); const l = cur; clearTimeout(tm); tm = setTimeout(() => { list(); if (l === cur) ar.open(l.id); save(); }, 350);
});
$('f-glb').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 15e6) { $('st').textContent = 'Το αρχείο ξεπερνά τα 15 MB.'; return; }
  const l = cur, u = await new Promise((y, n) => { const r = new FileReader(); r.onload = () => y(r.result); r.onerror = n; r.readAsDataURL(f); }); if (!atob(u.split(',')[1].slice(0, 8)).startsWith('glTF')) { $('st').textContent = 'Το αρχείο δεν είναι GLB.'; return; }
  l.glb = u.split(',')[1]; l.model = 'custom'; if (l === cur) { fill(); ar.open(l.id); } thumb(l); save();
});
const freeCard = () => { let n = 1; while (L.some(l => l.card === n)) n++; return n; };
const add = l => { L.push(l); ar.lessons = L; go(l); thumb(l); save(); $('f-title').focus(); };
$('new').onclick = () => add({ id: 'm' + Date.now(), card: freeCard(), letter: 'S', model: 'molecule', title: 'Νέο μάθημα', text: '', q: '', a: ['', '', ''], right: 0, why: '' });
$('dup').onclick = () => add({ ...structuredClone(cur), id: 'm' + Date.now(), card: freeCard(), title: cur.title + ' (αντίγραφο)' });
$('del').onclick = () => { if (L.length < 2) return; const i = L.indexOf(cur); gone = [cur, i]; L.splice(i, 1); ar.lessons = L; go(L[Math.max(0, i - 1)]); save(); $('undo').hidden = false; };
$('undo').onclick = () => { const [l, i] = gone; if (L.some(x => x.card === l.card)) l.card = freeCard(); L.splice(i, 0, l); ar.lessons = L; go(l); save(); $('undo').hidden = true; };
ar.addEventListener('lessonchange', e => { if (e.detail !== cur) go(e.detail, true); });
$('dx').onclick = () => $('dlg').close();

/* λήψεις: μέσα στο claude.ai με το downloads, αλλού με απλό link */
let dl = null; self.claude?.use?.('downloads').then(d => dl = d, () => { });
async function give(filename, data) {
  try { if (self.claude?.use) { dl ??= await self.claude.use('downloads'); if (!dl) throw 0; await dl.save({ filename, data }); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } return true; }
  catch { $('es').textContent = $('st').textContent = 'Η λήψη δεν ολοκληρώθηκε σε αυτόν τον browser.'; return false; }
}
function page(p) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), n = 58; c.width = 1240; c.height = 1754; x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 1754);
  L.slice(p * 4, p * 4 + 4).forEach((l, i) => {
    const X = i % 2 * 620, Y = (i >> 1) * 877, x0 = X + 78, y0 = Y + 110, code = dict.codeList[l.card]; x.strokeStyle = '#c4c8d8'; x.strokeRect(X + 12, Y + 12, 596, 853);
    x.fillStyle = '#000'; x.fillRect(x0, y0, n * 8, n * 8); x.fillStyle = '#fff'; for (let k = 0; k < 36; k++) if (code[k] === '1') x.fillRect(x0 + (k % 6 + 1) * n, y0 + ((k / 6 | 0) + 1) * n, n, n);
    x.fillStyle = '#141a3a'; x.font = '700 34px Commissioner,sans-serif'; const w = (l.title || '').split(' '); let s = '', y = Y + 690; for (const q of w) { if (s && x.measureText(s + ' ' + q).width > 480) { x.fillText(s, x0, y); y += 42; s = q; } else s = s ? s + ' ' + q : q; } x.fillText(s, x0, y);
    x.font = '400 26px Commissioner,sans-serif'; x.fillText(`${LETTERS[l.letter]}, κάρτα ${l.card}`, x0, y + 46);
  });
  c.toBlob(b => give(`kartes-ar-${p + 1}.png`, b), 'image/png');
}
export async function studentApp(lessons) {
  const src = (await Promise.all(['models.js', 'lessons.js', 'ar-steam.js'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.text(); })))).join('\n').replace(/^import .*$/gm, '').replace(/^export (?=const|class|async|function)/gm, '').replace(/<\/script/gi, '<\\/script');
  const js = 'https://cdn.jsdelivr.net/npm/', S = 'script';
  return `<!DOCTYPE html>
<html lang="el"><head><meta charset="utf-8"><title>Μαθήματα STEAM AR</title><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Commissioner:wght@400;600;750&display=swap">
<style>body{margin:0;background:#fff;color:#141a3a;font:16px/1.5 Commissioner,system-ui,sans-serif}nav{display:flex;gap:8px;overflow-x:auto;padding:12px 16px}nav button{flex:none;min-height:44px;padding:8px 16px;border:0;border-radius:8px;background:#fff3c2;color:inherit;font:600 16px Commissioner,system-ui,sans-serif;cursor:pointer}nav button[aria-pressed=true]{background:#ffd23f}</style>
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
const want = () => { const h = decodeURIComponent(location.hash.slice(1)); if (all.some(l => l.id === h)) p.open(h); };
p.lessons = all; want(); addEventListener('hashchange', want);
</${S}></body></html>`;
}
$('exp').onclick = async () => { $('es').textContent = 'Ετοιμάζεται…'; try { if (await give('steam-ar.html', new Blob([await studentApp(L)], { type: 'text/html' }))) $('es').textContent = 'Έτοιμο: steam-ar.html'; } catch { $('es').textContent = 'Δεν φορτώθηκαν τα αρχεία της εφαρμογής. Δοκίμασε ξανά.'; } };
const code = () => `<iframe src="https://ΤΟ-SITE-ΣΟΥ/steam-ar.html"\n  allow="camera; fullscreen" title="Μαθήματα AR"\n  style="width:100%;height:900px;border:0"></iframe>\n\n<!-- Για ένα μάθημα, πρόσθεσε το όνομά του: steam-ar.html#gears -->`;
$('code').textContent = code();
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(code()); $('es').textContent = 'Αντιγράφηκε'; } catch { getSelection().selectAllChildren($('code')); $('es').textContent = 'Επιλέχθηκε. Πάτησε αντιγραφή.'; } };

const old = await load(); if (Array.isArray(old) && old.length) L = old;
ar.lessons = L; go(L[0], true); thumbs = await thumbnails(L); list();
