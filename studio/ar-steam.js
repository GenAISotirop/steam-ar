// <ar-steam>: παίκτης μαθημάτων AR. Χρειάζεται το three (importmap) και τα cv.js, aruco.js του js-aruco2.
//   const p = document.querySelector('ar-steam'); p.lessons = LESSONS; p.open('gears');
import * as THREE from 'three';
import { MODELS, SOURCES } from './models.js';
import { LETTERS, LESSONS } from './lessons.js';
import { cleanEvents } from './events.js';

export const DICT = 'ARUCO_MIP_36h12';

/* ---------- Θέση κάρτας από τις 4 γωνίες της ---------- */
const OBJ = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]];
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];[b[i], b[p]] = [b[p], b[i]]; if (Math.abs(A[i][i]) < 1e-12) return null;
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; }
  return x;
}
// corners σε pixel, f = εστιακή απόσταση σε pixel. Επιστρέφει θέση και στροφή στο σύστημα της κάμερας του three.
export function cardPose(corners, w, h, f) {
  const uv = corners.map(c => [(c.x - w / 2) / f, -(c.y - h / 2) / f]), A = [], b = [];
  uv.forEach(([u, v], i) => { const [X, Y] = OBJ[i]; A.push([X, Y, 1, 0, 0, 0, -u * X, -u * Y], [0, 0, 0, X, Y, 1, -v * X, -v * Y]); b.push(u, v); });
  const H = solve(A, b); if (!H) return null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const q1 = V(H[0], H[3], -H[6]), q2 = V(H[1], H[4], -H[7]), k = 2 / (q1.length() + q2.length());
  const r1 = q1.normalize(), r3 = r1.clone().cross(q2).normalize(), r2 = r3.clone().cross(r1);
  let q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r1, r3, r2.negate())), t = V(H[2] * k, H[5] * k, -k);
  const step = (q, t, d) => { const a = V(d[0], d[1], d[2]), n = a.length(); return [n ? new THREE.Quaternion().setFromAxisAngle(a.divideScalar(n), n).multiply(q) : q.clone(), t.clone().add(V(d[3], d[4], d[5]))]; };
  const res = (q, t) => OBJ.flatMap(([X, Y], i) => { const p = V(X, 0, -Y).applyQuaternion(q).add(t); return [p.x / -p.z - uv[i][0], p.y / -p.z - uv[i][1]]; });
  const sum = r => r.reduce((s, x) => s + x * x, 0);
  let e = res(q, t), mu = 1e-6;
  for (let it = 0; it < 12; it++) {
    const J = Array.from({ length: 6 }, (_, j) => { const d = [0, 0, 0, 0, 0, 0]; d[j] = 1e-5; return res(...step(q, t, d)).map((x, i) => (x - e[i]) / 1e-5); });
    const N = J.map((a, i) => J.map((c, j) => a.reduce((s, x, n) => s + x * c[n], 0) + (i === j ? mu : 0))), d = solve(N, J.map(a => -a.reduce((s, x, n) => s + x * e[n], 0)));
    if (!d) break; const [Q, T] = step(q, t, d), E = res(Q, T);
    if (sum(E) < sum(e)) { q = Q; t = T; e = E; mu /= 5; } else mu *= 10;
  }
  return t.z < 0 ? { q, t, err: Math.sqrt(sum(e) / 4) * f } : null;
}

let det; const detector = () => det ??= new self.AR.Detector({ dictionaryName: DICT, maxHammingDistance: 4 });
const area = c => Math.abs(c.reduce((s, p, i) => { const n = c[(i + 1) % 4]; return s + p.x * n.y - n.x * p.y; }, 0)) / 2;
export function findCards(img, w, h, width) {
  const s = Math.min(1, width / Math.max(w, h)), c = findCards.c ??= document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
  return detector().detect(x.getImageData(0, 0, c.width, c.height))
    .map(m => ({ id: m.id, corners: m.corners.map(p => ({ x: p.x / s, y: p.y / s })) })).sort((a, b) => area(b.corners) - area(a.corners));
}

/* ---------- Μάθημα μέσα σε link (για QR) ---------- */
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
// Ένα μάθημα έχει το πρώτο στάδιο στα δικά του πεδία και τα επόμενα στο more, με τα ίδια πεδία.
export const stagesOf = l => [l, ...(l.more ?? [])];
const pack = l => [l.model, l.title, l.text, l.q, l.a, l.right, l.why, l.model === 'gallery' ? [l.src.u, l.src.id, l.src.by, l.src.n, l.src.li, l.src.h || 'icosa', l.src.r || 0] : 0, (l.ev ?? []).map(e => [e.w, e.v, e.d]), l.url || 0];
function unpack(p) {
  const T = x => String(x ?? ''), [model, title, text, q, a, right, why, s, ev, url] = p; if (!Object.hasOwn(MODELS, model) || model === 'custom') return null;
  const l = { model, title: T(title), text: T(text), q: T(q), a: (Array.isArray(a) ? a : []).slice(0, 3).map(T), right: +right, why: T(why), ev: cleanEvents(Array.isArray(ev) ? ev.map(e => ({ w: e?.[0], v: e?.[1], d: e?.[2] })) : []), url: T(url || '') };
  if (model === 'gallery') { if (!Array.isArray(s)) return null; l.src = { u: T(s[0]), id: T(s[1]), by: T(s[2]), n: T(s[3]), li: T(s[4]), h: T(s[5] ?? 'icosa') }; if (Array.isArray(s[6]) && s[6].length === 4 && s[6].every(Number.isFinite)) l.src.r = s[6]; if (!Object.hasOwn(SOURCES, l.src.h) || /(^|\/)\.\.?(\/|$)/.test(l.src.u)) return null; }
  return l;
}
// Επιστρέφει το κομμάτι μετά το # ή null όταν το μάθημα έχει αρχείο που υπάρχει μόνο στη συσκευή
export async function lessonHash(l) {
  if (stagesOf(l).some(x => x.model === 'custom')) return null;
  const same = LESSONS.find(x => x.id === l.id), J = x => JSON.stringify([x.card, x.letter, ...stagesOf(x).map(pack)]); if (same && J(same) === J(l)) return '#' + l.id;
  const u = new TextEncoder().encode(J(l)); return self.CompressionStream ? '#z=' + b64(await pipe(u, CompressionStream)) : '#j=' + b64(u);
}
export async function lessonFrom(hash) {
  const m = /^#([zj])=([\w-]+)$/.exec(hash); if (!m) return null;
  let u = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === 'z') u = await pipe(u, DecompressionStream);
  const [card, letter, ...r] = JSON.parse(new TextDecoder().decode(u)); if (!Number.isInteger(card)) return null;
  const S = (typeof r[0] === 'string' ? [r] : r.slice(0, 12)).map(unpack); // τα πρώτα QR είχαν ένα στάδιο χωρίς εσωτερικό πίνακα
  return S.length && S.every(Boolean) ? { ...S[0], id: 'qr', card, letter: String(letter), more: S.slice(1) } : null;
}

/* ---------- Σκηνή ---------- */
function makeScene() {
  const s = new THREE.Scene(), d = new THREE.DirectionalLight('#fff', 2.3);
  d.position.set(1.5, 3, 2); s.add(new THREE.HemisphereLight('#ffffff', '#8a90b0', 1.9), d); return s;
}
function free(o) { o.traverse(x => { x.geometry?.dispose(); for (const m of [x.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); }
export async function thumbnails(lessons, size = 240) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size, false);
  const out = {}, cam = new THREE.PerspectiveCamera(30, 1, .1, 20); cam.position.set(0, 2, 2.7); cam.lookAt(0, .18, 0);
  for (const l of lessons) try { const s = makeScene(), g = new THREE.Group(); s.add(g); const m = await MODELS[l.model][1](g, l); m.update(.02); r.render(s, cam); out[l.id] = r.domElement.toDataURL(); free(g); } catch { }
  r.dispose(); r.forceContextLoss(); return out;
}

const CSS = `
:host{display:block;container-type:inline-size;font:16px/1.5 Commissioner,system-ui,sans-serif;color:var(--ar-ink,#141a3a);--p:var(--ar-panel,#fff);--ln:var(--ar-line,#d5d9ea);--b:#2438c9;--hot:#d93a1c}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
.w{display:grid;background:var(--p);height:100%}
.st{position:relative;overflow:hidden;height:min(58vh,520px);background:#2438c9 linear-gradient(#ffffff1f 1px,transparent 1px) 0 0/100% 32px;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.st::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#ffffff1f 1px,transparent 1px) 0 0/32px 100%}
.fr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}.fr>*{position:absolute;inset:0;width:100%;height:100%}
.lb{pointer-events:none}.lb button{position:absolute;left:0;top:0;pointer-events:auto;font:600 13px/1.2 inherit;font-family:inherit;border:0;border-radius:6px;padding:6px 9px;background:#fff;color:#141a3a;white-space:nowrap;cursor:pointer;box-shadow:0 2px 0 #0003}
.lb button[aria-pressed=true]{background:#ffd23f}
.bar{position:absolute;left:12px;right:12px;display:flex;gap:8px;flex-wrap:wrap;z-index:2}.top{top:calc(12px + env(safe-area-inset-top,0px));justify-content:flex-end}.bot{bottom:12px;flex-wrap:nowrap}.bot .btn{padding-inline:12px;line-height:1.2}
button,select{font:inherit}.btn{min-height:44px;padding:9px 16px;border:0;border-radius:8px;background:#fff;color:#141a3a;font-weight:650;cursor:pointer;box-shadow:0 0 0 1px #141a3a33,0 2px 6px #141a3a40}.btn.hot{background:var(--hot);color:#fff}
.btn[aria-pressed=true]{background:#ffd23f}
:focus-visible{outline:3px solid #ffd23f;outline-offset:2px;box-shadow:0 0 0 2px #141a3a}
.msg{position:absolute;left:16px;right:16px;top:calc(68px + env(safe-area-inset-top,0px));margin:auto;width:fit-content;max-width:420px;background:#141a3af0;color:#fff;border-radius:8px;padding:10px 14px;z-index:2;text-align:center;pointer-events:none}
@keyframes pop{from{transform:scale(.92)}}.say{position:absolute;left:12px;right:12px;top:calc(68px + env(safe-area-inset-top,0px));margin:auto;width:fit-content;max-width:440px;background:#ffd23f;color:#141a3a;border-radius:10px;padding:12px 16px;z-index:3;font-size:18px;font-weight:600;line-height:1.35;text-align:center;pointer-events:none;overflow-wrap:anywhere}@media(prefers-reduced-motion:no-preference){.say{animation:pop .2s}}.inf{position:absolute;left:12px;right:12px;bottom:68px;background:#fff;color:#141a3a;border-radius:8px;padding:10px 14px;z-index:2;max-width:440px}.inf b{display:block}
.ov{position:absolute;inset:0;z-index:5;background:#000;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:10px;padding:10px;padding-top:calc(10px + env(safe-area-inset-top,0px));justify-items:center}.ov div{width:100%;height:100%}.ov iframe,.ov video{width:100%;height:100%;border:0}.sg{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;text-align:center}.sg .btn:disabled{opacity:.4;cursor:default}.dots{display:flex;gap:4px;justify-content:center;margin-top:4px}.dots i{flex:0 1 22px;height:6px;border-radius:3px;background:var(--ln)}.dots .on{background:var(--hot)}#go{text-align:center;text-decoration:none}
.pn{padding:18px 16px 22px;display:grid;gap:14px;align-content:start}
h2{margin:0;font-size:24px;line-height:1.15;font-weight:750;text-wrap:balance}p{margin:0}.sub{font-size:14px;opacity:.8}a.sub{color:inherit;overflow-wrap:anywhere}
.c label{display:flex;justify-content:space-between;gap:12px;font-weight:600;font-size:15px}.c{display:grid;gap:12px}output{font-variant-numeric:tabular-nums}
input[type=range]{width:100%;height:32px;margin:0;accent-color:var(--hot)}.tg{align-items:center;min-height:44px;cursor:pointer}.tg input{width:26px;height:26px;accent-color:var(--hot)}
select{width:100%;min-height:44px;border:1px solid var(--ln);border-radius:8px;background:var(--p);color:inherit;padding:0 10px;margin-top:4px}
.ro{background:#ffd23f;color:#141a3a;border-radius:8px;padding:10px 14px;font-weight:600;font-variant-numeric:tabular-nums}
.q{border-top:1px solid var(--ln);padding-top:14px;display:grid;gap:8px}.q button{min-height:44px;text-align:start;padding:9px 14px;border:1px solid var(--ln);border-radius:8px;background:none;color:inherit;cursor:pointer}
.q .ok{background:#0f7a55;color:#fff}.q .no{background:#b3261e;color:#fff}
@container(min-width:760px){.w{grid-template-columns:minmax(0,1fr) 340px}.st{height:600px}.pn{max-height:600px;overflow:auto;padding:24px}}
:host([mode=ar]){position:fixed;inset:0;z-index:50}:host([mode=ar]) #txt,:host([mode=ar]) #note,:host([mode=ar]) #cr{order:7}:host([mode=ar]) .q{order:6}:host([mode=ar]) .st{height:auto;background:#000}:host([mode=ar]) .st::before{display:none}
:host([mode=ar]) .w{grid-template-rows:minmax(0,1fr) minmax(0,auto)}:host([mode=ar]) .pn{max-height:34vh;max-height:34dvh;overflow:auto;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))}
@container(min-width:760px){:host([mode=ar]) .w{grid-template-rows:minmax(0,1fr)}:host([mode=ar]) .pn{max-height:none}}
`;
const HTML = `<div class="w"><div class="st"><div class="fr"><video playsinline muted hidden></video><canvas class="ph" hidden></canvas><canvas class="gl"></canvas><div class="lb"></div></div>
<div class="bar top"><button class="btn" id="lab" aria-pressed="true">Ετικέτες</button><button class="btn" id="hold" aria-pressed="false" hidden>Χωρίς κάρτα</button><button class="btn" id="x" hidden>Κλείσιμο</button></div>
<p class="msg" role="status" hidden></p><p class="say" role="status" hidden></p><div class="ov" hidden><div></div><button class="btn" id="ox">Κλείσιμο βίντεο</button></div><div class="inf" hidden><b></b><span></span></div>
<div class="bar bot"><button class="btn hot" id="cam">Άνοιγμα κάμερας</button><button class="btn" id="pic">Φωτογραφία κάρτας</button><input type="file" accept="image/*" id="file" hidden></div></div>
<div class="pn"><div class="sg" hidden><button class="btn" id="sp">Πίσω</button><div><b id="sn"></b><span class="dots"></span></div><button class="btn hot" id="sx">Επόμενο</button></div><a class="btn hot" id="go" hidden></a><div><p class="sub" id="let"></p><h2></h2></div><p id="txt"></p><div class="c"></div><p class="ro" hidden></p><p class="sub" id="note"></p><a class="sub" id="cr" target="_blank" rel="noopener" hidden></a><div class="q"></div></div></div>`;

export class ArSteam extends HTMLElement {
  #L = []; #t = 0; #seq = 0;
  constructor() {
    super(); const r = this.attachShadow({ mode: 'open' }); r.innerHTML = `<style>${CSS}</style>${HTML}`;
    this.$ = s => r.querySelector(s);
    this.view = { yaw: .5, pitch: .62, zoom: 1 }; this.pose = null; this.labels = true; this.#calm();
    const on = (s, f) => this.$(s).addEventListener('click', f);
    on('#cam', () => this.camera()); on('#pic', () => this.$('#file').click()); on('#x', () => this.stop()); on('#sp', () => this.go(this.stage - 1)); on('#sx', () => this.go(this.stage + 1)); on('#ox', () => this.#shut());
    on('#go', e => { if (!this.m?.act?.link) { e.preventDefault(); this.act(); } });
    on('#lab', () => { this.labels = !this.labels; this.$('#lab').setAttribute('aria-pressed', this.labels); });
    on('#hold', () => { this.float = !this.float; this.pose = null; this.$('#hold').setAttribute('aria-pressed', this.float); });
    this.$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) this.photo(f); });
    this.#gestures(); r.addEventListener('pointerdown', () => this.#unlock(), { capture: true });
  }
  connectedCallback() {
    if (!this.r) {
      try { this.r = new THREE.WebGLRenderer({ canvas: this.$('.gl'), antialias: true, alpha: true }); } catch { this.say('Ο browser δεν υποστηρίζει γραφικά WebGL.'); return; }
      this.r.setPixelRatio(Math.min(2, devicePixelRatio)); this.scene = makeScene(); this.root = new THREE.Group(); this.root.visible = false; this.scene.add(this.root);
      this.cam = new THREE.PerspectiveCamera(30, 1, .05, 60); this.ray = new THREE.Raycaster();
    }
    this.r.setAnimationLoop(t => this.#frame(t));
  }
  disconnectedCallback() { this.stop(); this.r?.setAnimationLoop(null); }
  get lessons() { return this.#L; }
  set lessons(v) { this.#L = v; if (v.length) this.open(this.lesson && v.some(l => l.id === this.lesson.id) ? this.lesson.id : v[0].id); }
  say(t) { const m = this.$('.msg'); if (m.textContent !== t) m.textContent = t; m.hidden = !t; }

  async open(id, stage = 0) {
    const base = this.#L.find(x => x.id === id); if (!base) return; const S = stagesOf(base); stage = Math.min(S.length - 1, Math.max(0, stage)); this.base = base; this.stage = stage;
    const l = stage ? { ...S[stage], id: base.id, card: base.card, letter: base.letter } : base; this.#stages(S); const n = ++this.#seq, g = new THREE.Group(); this.lesson = l;
    this.$('h2').textContent = l.title; this.$('#txt').textContent = l.text; this.$('#let').textContent = `${LETTERS[l.letter] ?? ''}, κάρτα ${l.card}`;
    this.#quiz(l); this.pick(null); this.#calm(); this.#shut(); if (l.model === 'gallery') this.say('Φορτώνει το μοντέλο…'); let m;
    try { m = await MODELS[l.model][1](g, l); if (n === this.#seq && this.mode !== 'ar') this.say(''); }
    catch (e) { console.error(e); if (n === this.#seq) this.say(l.model === 'gallery' ? 'Το δωρεάν μοντέλο δεν κατέβηκε. Έλεγξε τη σύνδεση ή διάλεξε άλλο.' : 'Το αρχείο 3D δεν άνοιξε. Δοκίμασε άλλο GLB.'); m = { parts: [], params: [], values: {}, update() { }, readout: () => '' }; }
    if (n !== this.#seq) { free(g); return; }
    if (this.g) { this.root?.remove(this.g); this.m?.dispose?.(); free(this.g); }
    this.g = g; this.m = m; this.root?.add(g); this.#controls(); this.view.zoom = 1; this.#calm();
    this.dispatchEvent(new CustomEvent('lessonchange', { detail: base }));
  }
  #stages(S) {
    const b = this.$('.sg'); b.hidden = S.length < 2; if (b.hidden) return; this.$('#sn').textContent = `Στάδιο ${this.stage + 1} από ${S.length}`;
    this.$('#sp').disabled = !this.stage; this.$('#sx').disabled = this.stage === S.length - 1; this.$('.dots').replaceChildren(...S.map((_, i) => { const d = document.createElement('i'); d.className = i <= this.stage ? 'on' : ''; return d; }));
  }
  go(n) { if (n !== this.stage && n >= 0 && n < stagesOf(this.base).length) return this.open(this.base.id, n); }
  // Άνοιγμα ιστοσελίδας ή βίντεο από τον πίνακα
  act() {
    const a = this.m?.act; if (!a) return; if (a.link) { this.$('#go').click(); return; } if (a.toggle?.()) return;
    const o = this.$('.ov'), f = document.createElement(a.frame ? 'iframe' : 'video'); if (a.frame) { f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; } else { f.controls = f.autoplay = f.playsInline = true; } f.title = 'Βίντεο'; f.src = a.frame ?? a.file; o.querySelector('div').replaceChildren(f); o.hidden = false;
  }
  #shut() { const o = this.$('.ov'); o.querySelector('div').replaceChildren(); o.hidden = true; }
  #controls() {
    const box = this.$('.c'), m = this.m; box.replaceChildren(); this.$('#note').textContent = m.note ?? ''; this.$('#note').hidden = !m.note;
    const cr = this.$('#cr'); cr.hidden = !m.credit; if (m.credit) { cr.textContent = m.credit.text; cr.href = m.credit.url; }
    const go = this.$('#go'); go.hidden = !m.act; if (m.act) { go.textContent = m.act.label; if (m.act.link) { go.href = m.act.link; go.target = '_blank'; go.rel = 'noopener'; } else { go.removeAttribute('target'); go.href = '#'; } }
    for (const p of m.params) {
      const l = document.createElement('label'), set = v => { m.values[p.key] = v; m.changed?.(); this.pick(null); };
      if (p.options) {
        l.style.display = 'block'; l.append(p.label); const s = document.createElement('select'); s.id = 'p-' + p.key; for (const [v, t] of p.options) s.add(new Option(t, v)); s.value = m.values[p.key]; s.onchange = () => set(s.value); l.append(s); box.append(l);
      } else {
        const i = document.createElement('input'); i.id = 'p-' + p.key;
        if (p.toggle) { l.className = 'tg'; i.type = 'checkbox'; i.checked = m.values[p.key]; i.onchange = () => set(i.checked); l.append(p.label, i); box.append(l); }
        else {
          const o = document.createElement('output'), show = () => o.textContent = m.values[p.key].toLocaleString('el-GR');
          i.type = 'range'; i.min = p.min; i.max = p.max; i.step = p.step; i.value = m.values[p.key]; i.oninput = () => { set(+i.value); show(); }; show();
          l.htmlFor = i.id; l.append(p.label, o); const d = document.createElement('div'); d.append(l, i); box.append(d);
        }
      }
    }
  }
  #quiz(l) {
    const q = this.$('.q'); q.replaceChildren(); q.hidden = !l.q; if (!l.q) return;
    const t = document.createElement('b'), f = document.createElement('p'); t.textContent = l.q; f.setAttribute('role', 'status'); q.append(t);
    l.a.forEach((a, i) => { if (!a) return; const b = document.createElement('button'); b.textContent = a; b.onclick = () => { q.querySelectorAll('button').forEach(x => x.className = ''); const ok = i === l.right; b.className = ok ? 'ok' : 'no'; this.fire(ok ? 'right' : 'wrong'); f.textContent = ok ? 'Σωστό. ' + (l.why ?? '') : 'Όχι ακόμη. Πειραματίσου με το μοντέλο και ξαναδοκίμασε.'; }; q.append(b); });
    q.append(f);
  }
  pick(i) {
    this.sel = i; const p = this.m?.parts[i], b = this.$('.inf'); b.hidden = i == null || !p; if (!p) return;
    b.querySelector('b').textContent = p.name; b.querySelector('span').textContent = p.info;
  }

  /* events */
  // Μηδενίζει ό,τι έκαναν τα events και σταματά όσα τρέχουν
  #calm() {
    this.run = (this.run ?? 0) + 1; this.busyEv = new Set(); this.begun = null; this.timed = new Set(); this.fx = { spin: 0, scale: 1, y: 0, on: true }; this.$('.say').hidden = true;
    self.speechSynthesis?.cancel(); if (this.conf) { this.root?.remove(this.conf); this.conf = null; }
  }
  // Τα κινητά επιτρέπουν ήχο μόνο αφού ο χρήστης αγγίξει την οθόνη
  #unlock() {
    if (this.snd) return; const A = self.AudioContext ?? self.webkitAudioContext; if (A) { this.snd = new A(); this.snd.resume?.(); }
    if (self.speechSynthesis && this.lesson?.ev?.some(e => e.d.some(a => a[0] === 'speak'))) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
  }
  fire(w, v) { (this.lesson?.ev ?? []).forEach(e => { if (e.w === w && (w !== 'part' || e.v === v)) this.play(e); }); }
  async play(e) {
    if (this.busyEv.has(e)) return; const run = this.run, busy = this.busyEv, ok = () => run === this.run; busy.add(e); let said = false;
    for (const [a, v] of e.d) { if (!ok()) return; if (a === 'say') said = true; await this.#act(a, v, ok); }
    if (!ok()) return; if (said) this.$('.say').hidden = true; busy.delete(e);
  }
  #tween(sec, f, ok) { return new Promise(done => { const t0 = performance.now(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const go = () => { if (!ok()) return done(); const k = calm ? 1 : Math.min(1, (performance.now() - t0) / 1000 / sec); f(k * k * (3 - 2 * k), k); k < 1 ? requestAnimationFrame(go) : done(); }; go(); }); }
  async #act(a, v, ok) {
    const X = this.fx, wait = s => new Promise(r => setTimeout(r, s * 1000)), T = String(v ?? '');
    if (a === 'wait') return wait(v);
    if (a === 'say') { const p = this.$('.say'); p.textContent = T; p.hidden = !T; return T ? wait(Math.max(2.5, T.length * .065)) : 0; }
    if (a === 'speak') { if (!self.speechSynthesis || !T) return; return Promise.race([wait(4 + T.length * .15), new Promise(r => { const u = this.utt = new SpeechSynthesisUtterance(T); u.lang = 'el-GR'; const g = speechSynthesis.getVoices().find(x => x.lang?.startsWith('el')); if (g) u.voice = g; u.onend = u.onerror = r; speechSynthesis.speak(u); })]); }
    if (a === 'sound') { const c = this.snd; if (!c) return; [660, 990].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .13; o.frequency.value = f; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .36); }); return wait(.5); }
    if (a === 'spin') { const s = X.spin; return this.#tween(Math.max(.4, Math.abs(v) * 1.4), k => X.spin = s + k * v * 2 * Math.PI, ok); }
    if (a === 'size') { const s = X.scale; return this.#tween(.8, k => X.scale = s + (v / 100 - s) * k, ok); }
    if (a === 'jump') return this.#tween(.9, (_, k) => X.y = Math.abs(Math.sin(k * 2 * Math.PI)) * .35 * (1 - k), ok);
    if (a === 'hide') { X.on = false; return; } if (a === 'reveal') { X.on = true; return; }
    if (a === 'next') { this.go(this.stage + 1); return; } if (a === 'stage') { this.go(Math.round(v) - 1); return; }
    if (a === 'party') {
      const C = new THREE.Group(), geo = new THREE.PlaneGeometry(.05, .08), M = ['#ff5a3c', '#ffd23f', '#2fb7a3', '#ffffff', '#ff8fb0'].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      const B = Array.from({ length: 60 }, (_, i) => { const o = new THREE.Mesh(geo, M[i % 5]), t = Math.random() * 6.3, r = .3 + Math.random() * .7; o.v = [Math.cos(t) * r, 1.6 + Math.random(), Math.sin(t) * r, Math.random() * 12]; C.add(o); return o; });
      if (this.conf) this.root.remove(this.conf); this.conf = C; this.root.add(C);
      await this.#tween(1.8, (_, k) => { const t = k * 1.8; for (const o of B) { o.position.set(o.v[0] * t, .3 + o.v[1] * t - 1.4 * t * t, o.v[2] * t); o.rotation.set(o.v[3] * t, o.v[3] * t * .7, 0); } }, ok);
      this.root.remove(C); geo.dispose(); M.forEach(m => m.dispose()); if (this.conf === C) this.conf = null;
    }
  }

  /* κάμερα και φωτογραφία */
  #enter() { this.#calm(); this.mode = 'ar'; this.setAttribute('mode', 'ar'); this.pose = null; this.float = false; this.$('#hold').setAttribute('aria-pressed', false); this.$('#hold').hidden = this.$('#x').hidden = false; this.$('#cam').hidden = true; this.view.zoom = 1; this.view.yaw = 0; }
  async camera() {
    if (this.busy) return; this.busy = true; let s;
    try {
      if (!self.AR) throw Object.assign(new Error('aruco'), { name: 'Lib' });
      s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      const v = this.$('video'); v.srcObject = s; await v.play(); this.stop(); this.stream = s; v.srcObject = s; v.play().catch(() => { }); v.hidden = false; this.#enter();
    } catch (e) {
      s?.getTracks().forEach(t => t.stop());
      this.say(e.name === 'Lib' ? 'Δεν φορτώθηκε η αναγνώριση καρτών. Έλεγξε τη σύνδεση και άνοιξε ξανά τη σελίδα.' : e.name === 'NotFoundError' ? 'Δεν βρέθηκε κάμερα στη συσκευή. Δοκίμασε «Φωτογραφία κάρτας».' : 'Η κάμερα δεν είναι διαθέσιμη εδώ. Δοκίμασε «Φωτογραφία κάρτας» ή άνοιξε τη σελίδα στο Safari ή στο Chrome.');
    } finally { this.busy = false; }
  }
  async photo(file) {
    const url = URL.createObjectURL(file), img = new Image(); img.src = url;
    try { await img.decode(); } catch { this.say('Η εικόνα δεν άνοιξε. Δοκίμασε JPG ή PNG.'); return; } finally { URL.revokeObjectURL(url); }
    if (!self.AR) { this.say('Δεν φορτώθηκε η αναγνώριση καρτών. Έλεγξε τη σύνδεση.'); return; }
    this.stop(); const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = this.$('.ph'); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.hidden = false; this.#enter(); this.still = true;
    let hit; for (const w of [1600, 1000, 640, 400]) if (hit = findCards(c, c.width, c.height, w).find(m => this.#L.some(l => l.card === m.id))) break;
    if (hit) { this.say(''); this.#see(hit, c.width, c.height, .75, true); } else { this.float = true; this.$('#hold').setAttribute('aria-pressed', true); this.say('Δεν βρέθηκε κάρτα. Βγάλε τη φωτογραφία με όλη την κάρτα και το λευκό περιθώριό της μέσα στο κάδρο.'); }
  }
  stop() {
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.still = false; this.mode = null; this.removeAttribute('mode'); this.pose = this.goal = null; this.float = false; const v = this.$('video'); v.srcObject = null; v.hidden = true; this.$('.ph').hidden = true;
    this.$('#hold').hidden = this.$('#x').hidden = true; this.$('#cam').hidden = false; this.view = { yaw: .5, pitch: .62, zoom: 1 }; this.say(''); this.#calm();
  }
  #see(m, w, h, fr, snap) {
    const p = cardPose(m.corners, w, h, fr * Math.max(w, h)); if (!p) return;
    const l = this.#L.find(x => x.card === m.id);
    if (l.id !== this.lesson.id) { if (!snap && this.cand !== l.id) { this.cand = l.id; this.cn = 0; } if (!snap && ++this.cn < 3) return; this.cand = null; this.pose = null; this.open(l.id); }
    this.seen = performance.now(); this.goal = p; if (!this.pose || snap) this.pose = { q: p.q.clone(), t: p.t.clone() };
  }

  #gestures() {
    const st = this.$('.st'), P = new Map(); let moved, gap;
    const dist = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    st.addEventListener('pointerdown', e => { if (e.target.closest('button,.inf,.ov')) return; st.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = P.size > 1 ? 99 : 0; if (P.size === 2) gap = dist(); });
    st.addEventListener('pointermove', e => {
      const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const d = dist(); this.#zoom(d / gap); gap = d; } else { this.view.yaw += dx * .009; this.view.pitch = Math.min(1.5, Math.max(-.1, this.view.pitch + dy * .007)); }
    });
    const up = e => { if (P.delete(e.pointerId) && e.type === 'pointerup' && moved < 6) this.#tap(e); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', e => { if (this.mode !== 'ar' && !e.ctrlKey) return; e.preventDefault(); this.#zoom(Math.exp(-e.deltaY * .002)); }, { passive: false });
    st.tabIndex = 0; st.setAttribute('aria-label', 'Τρισδιάστατο μοντέλο. Βέλη για περιστροφή, συν και πλην για μέγεθος.');
    st.addEventListener('keydown', e => { if (e.target !== st) return; const v = this.view, k = { ArrowLeft: () => v.yaw -= .15, ArrowRight: () => v.yaw += .15, ArrowUp: () => v.pitch = Math.max(-.1, v.pitch - .1), ArrowDown: () => v.pitch = Math.min(1.5, v.pitch + .1), '+': () => this.#zoom(1.1), '=': () => this.#zoom(1.1), '-': () => this.#zoom(.9) }[e.key]; if (k) { k(); e.preventDefault(); } });
  }
  #zoom(k) { this.view.zoom = Math.min(3, Math.max(.4, this.view.zoom * k)); }
  #tap(e) {
    if (!this.root?.visible || !this.m) return; const b = this.$('.gl').getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
    const h = this.ray.intersectObject(this.g, true)[0] ?? (this.ray.ray.intersectsBox(new THREE.Box3().setFromObject(this.g)) ? {} : null);  let i = -1; for (let o = h?.object; o && i < 0; o = o.parent) i = this.m.parts.findIndex(p => p.obj === o); this.pick(i < 0 ? null : i); if (h) { this.act(); this.fire('tap'); if (i >= 0) this.fire('part', this.m.parts[i].name); }
  }

  #frame(t) {
    const dt = Math.min(.05, (t - this.#t) / 1000 || 0); this.#t = t; if (!this.m) return;
    const st = this.$('.st'), W = st.clientWidth, H = st.clientHeight, v = this.$('video'), ph = this.$('.ph'), ar = this.mode === 'ar'; if (!W || !H) return;
    let w = W, h = H, sw, sh, fr = .85;
    if (ar) { sw = this.still ? ph.width : v.videoWidth; sh = this.still ? ph.height : v.videoHeight; if (!sw) return; if (this.still) fr = .75; const k = this.still ? Math.min(W / sw, H / sh) : Math.max(W / sw, H / sh); w = sw * k; h = sh * k; }
    w = Math.round(w); h = Math.round(h); const pr = Math.min(2, devicePixelRatio);
    if (this.fw !== w || this.fh !== h || this.pr !== pr) { this.fw = w; this.fh = h; this.pr = pr; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const f = this.$('.fr').style; f.width = w + 'px'; f.height = h + 'px'; }
    this.cam.fov = ar ? 2 * Math.atan(sh / 2 / (fr * Math.max(sw, sh))) * 180 / Math.PI : 30; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (ar && !this.still && !this.float && !document.hidden && t - (this.dt ?? 0) > 45 && v.readyState > 1) {
      this.dt = t; const m = findCards(v, sw, sh, 640).find(m => this.#L.some(l => l.card === m.id)); if (m) this.#see(m, sw, sh, fr);
      if (performance.now() - (this.seen ?? 0) > 700) { this.pose = this.goal = null; this.say('Στρέψε την κάμερα σε μια κάρτα AR, με το λευκό περιθώριό της μέσα στο κάδρο.'); } else this.say('');
    }
    const R = this.root, V = this.view;
    if (ar && !this.float) {
      R.visible = !!this.pose; if (this.pose) { const k = this.still ? 1 : 1 - Math.exp(-dt * 14); this.pose.t.lerp(this.goal.t, k); this.pose.q.slerp(this.goal.q, k); R.position.copy(this.pose.t); R.quaternion.copy(this.pose.q); }
      this.g.rotation.y = V.yaw;
    } else {
      if (ar && !this.still) this.say('');
      const half = Math.tan(this.cam.fov * Math.PI / 360), d = 1.2 / (half * Math.min(1, w / h, ar ? W / w : 1, ar ? W / h : 1));
      R.visible = true; R.quaternion.setFromEuler(new THREE.Euler(V.pitch, 0, 0)); R.position.set(0, -.12, -d); this.g.rotation.y = V.yaw;
    }
    const X = this.fx;
    // Στην επεξεργασία (quiet) τα events δεν ξεκινούν μόνα τους έξω από την κάμερα
    if (R.visible && (ar || !this.hasAttribute('quiet'))) {
      if (this.begun == null) { this.begun = t; this.fire('show'); if (ar && !this.float) this.fire('card'); }
      for (const e of this.lesson.ev ?? []) if (e.w === 'time' && !this.timed.has(e) && t - this.begun > e.v * 1000) { this.timed.add(e); this.play(e); }
    }
    this.g.visible = X.on; this.g.rotation.y = V.yaw + X.spin; this.g.position.y = X.y; this.g.scale.setScalar(V.zoom * X.scale);
    // Στην κάμερα ο πίνακας κοιτά πάντα τον μαθητή, ώστε το κείμενο να διαβάζεται από κάθε θέση
    const bd = this.m.board; if (bd) { if (ar) { this.g.getWorldQuaternion(bd.quaternion).invert(); } else bd.rotation.set(-.45, 0, 0); } this.m.update(dt); this.r.render(this.scene, this.cam); this.#labels(w, h, W, H);
    if (t - (this.rt ?? 0) > 150) { this.rt = t; const s = this.m.readout(), o = this.$('.ro'); if (o.textContent !== s) o.textContent = s; o.hidden = !s; }
  }
  #labels(w, h, W, H) {
    const box = this.$('.lb'), P = this.m.parts; while (box.children.length > P.length) box.lastChild.remove();
    while (box.children.length < P.length) { const b = document.createElement('button'), i = box.children.length; b.onclick = () => { const p = this.m.parts[i]; if (this.sel === i) this.pick(null); else { this.pick(i); this.fire('part', p.name); } }; box.append(b); }
    const used = [], p = new THREE.Vector3(), L = (w - W) / 2, T = (h - H) / 2, order = P.map((_, i) => i).sort((a, b) => (b === this.sel) - (a === this.sel));
    for (const i of order) {
      const b = box.children[i]; if (b.textContent !== P[i].name) { b.textContent = P[i].name; b.w = 0; } b.setAttribute('aria-pressed', i === this.sel);
      let show = this.root.visible && this.fx.on && (this.labels || i === this.sel);
      if (show) {
        b.style.display = ''; b.w ||= b.offsetWidth; P[i].obj.getWorldPosition(p).project(this.cam);
        const x = Math.min(L + W - b.w - 6, Math.max(L + 6, (p.x + 1) / 2 * w - b.w / 2)), y = (1 - p.y) / 2 * h - 44, hit = used.some(u => x < u[0] + u[2] + 3 && u[0] < x + b.w + 3 && Math.abs(y - u[1]) < 31);
        show = p.z < 1 && !hit && y > T + 62 && y < T + H - 70; if (show) { used.push([x, y, b.w]); b.style.transform = `translate(${x}px,${y}px)`; }
      }
      b.style.display = show ? '' : 'none';
    }
  }
}
customElements.define('ar-steam', ArSteam);
