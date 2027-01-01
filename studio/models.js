// Τα τρισδιάστατα μοντέλα. Κάθε builder γεμίζει ένα THREE.Group και επιστρέφει
// { parts:[{obj,name,info}], params:[...], values:{}, update(dt), changed(), readout() }.
// Μονάδα μήκους: 1 = πλευρά της κάρτας AR. Ο άξονας y δείχνει έξω από την κάρτα.
import * as THREE from 'three';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const ball = (r, c, o) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), mat(c, o));
const anchor = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
const el = (n, d = 1) => n.toLocaleString('el-GR', { minimumFractionDigits: d, maximumFractionDigits: d });
function rod(a, b, r, m) {
  const d = b.clone().sub(a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m);
  o.position.copy(a).addScaledVector(d, .5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}

function solar(g) {
  const P = [
    ['Ερμής', .2, .022, 88, '#b9a48f', 'Ο μικρότερος και ταχύτερος πλανήτης: ένας γύρος σε 88 ημέρες.'],
    ['Αφροδίτη', .28, .036, 224.7, '#e8c27a', 'Ο πιο καυτός πλανήτης, περίπου 465 °C, λόγω φαινομένου θερμοκηπίου.'],
    ['Γη', .37, .038, 365.25, '#3d8bff', 'Μία περιφορά γύρω από τον Ήλιο είναι ένα έτος: 365,25 ημέρες.'],
    ['Άρης', .46, .028, 687, '#e0583a', 'Κόκκινος από οξείδια του σιδήρου. Το έτος του κρατά 687 ημέρες.'],
    ['Δίας', .59, .078, 4331, '#d9a878', 'Ο μεγαλύτερος πλανήτης. Μία περιφορά κρατά σχεδόν 12 γήινα έτη.'],
    ['Κρόνος', .74, .064, 10747, '#ecd59a', 'Οι δακτύλιοί του είναι κυρίως πάγος. Μία περιφορά: περίπου 29 έτη.'],
    ['Ουρανός', .86, .048, 30589, '#9fe3e6', 'Περιστρέφεται σχεδόν ξαπλωμένος. Μία περιφορά: περίπου 84 έτη.'],
    ['Ποσειδώνας', .97, .046, 59800, '#4a63e8', 'Ο πιο μακρινός πλανήτης. Μία περιφορά: περίπου 165 έτη.']];
  const h = .22, sun = ball(.11, '#ffc531', { emissive: '#ff9d00', emissiveIntensity: .9 });
  sun.position.y = h; g.add(sun);
  const parts = [{ obj: sun, name: 'Ήλιος', info: 'Περιέχει πάνω από το 99,8% της μάζας του ηλιακού συστήματος.' }];
  const ps = P.map(([name, r, s, T, c, info], i) => {
    const ring = mesh(new THREE.TorusGeometry(r, .0025, 6, 96), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 }), 0, h);
    ring.rotation.x = Math.PI / 2; g.add(ring);
    const b = ball(s, c); g.add(b);
    if (name === 'Κρόνος') { const k = mesh(new THREE.RingGeometry(.082, .125, 48), mat('#d8c08a', { side: THREE.DoubleSide })); k.rotation.x = -1.2; b.add(k); }
    parts.push({ obj: b, name, info });
    return { b, r, T, a0: i * 2.4 };
  });
  let days = 0;
  const m = { parts, values: { v: 20 }, params: [{ key: 'v', label: 'Ημέρες ανά δευτερόλεπτο', min: 0, max: 200, step: 5 }] };
  m.update = dt => {
    days += dt * m.values.v;
    for (const p of ps) { const a = p.a0 + days / p.T * 2 * Math.PI; p.b.position.set(Math.cos(a) * p.r, h, -Math.sin(a) * p.r); }
  };
  m.readout = () => `Πέρασαν ${el(days, 0)} ημέρες. Περιφορές: Ερμής ${el(days / 88)}, Γη ${el(days / 365.25)}, Δίας ${el(days / 4331, 2)}`;
  m.note = 'Οι σχέσεις των περιόδων είναι πραγματικές. Μεγέθη και αποστάσεις δεν είναι υπό κλίμακα.';
  return m;
}

function molecule(g) {
  const A = {
    O: ['Οξυγόνο (O)', '#e8402f', .19, 'Σχηματίζει συνήθως δύο ομοιοπολικούς δεσμούς.'],
    H: ['Υδρογόνο (H)', '#f6f6f2', .12, 'Έχει ένα ηλεκτρόνιο και σχηματίζει έναν δεσμό.'],
    C: ['Άνθρακας (C)', '#3b3f46', .18, 'Σχηματίζει τέσσερις δεσμούς, γι’ αυτό είναι η βάση της οργανικής χημείας.'],
    N: ['Άζωτο (N)', '#3f6df0', .18, 'Σχηματίζει τρεις δεσμούς και έχει ένα μη δεσμικό ζεύγος.']
  };
  const rad = d => d * Math.PI / 180, flat = a => [-1, 1].map(s => [Math.sin(rad(a / 2)) * s, -Math.cos(rad(a / 2)), 0]);
  const cone = a => { const s = Math.sqrt((1 - Math.cos(rad(a))) / 1.5), c = -Math.sqrt(1 - s * s); return [0, 1, 2].map(i => [s * Math.cos(i * 2.0944), c, s * Math.sin(i * 2.0944)]); };
  const M = {
    H2O: ['Νερό, H₂O', 'O', 'H', flat(104.5), 1, 'γωνιακό', '104,5°'],
    CO2: ['Διοξείδιο του άνθρακα, CO₂', 'C', 'O', [[-1, 0, 0], [1, 0, 0]], 2, 'γραμμικό', '180°'],
    NH3: ['Αμμωνία, NH₃', 'N', 'H', cone(107), 1, 'τριγωνική πυραμίδα', '107°'],
    CH4: ['Μεθάνιο, CH₄', 'C', 'H', [[0, 1, 0], ...cone(109.47)], 1, 'τετράεδρο', '109,5°']
  };
  const box = new THREE.Group(); box.position.y = .55; g.add(box);
  const m = {
    parts: [], values: { k: 'H2O' },
    params: [{ key: 'k', label: 'Μόριο', options: Object.entries(M).map(([k, v]) => [k, v[0]]) }]
  };
  m.changed = () => {
    box.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); box.clear(); m.parts.length = 0;
    const [, c, o, dirs, order] = M[m.values.k], add = (k, p) => {
      const b = ball(A[k][2], A[k][1], { roughness: .3 }); b.position.copy(p); box.add(b);
      m.parts.push({ obj: b, name: A[k][0], info: A[k][3] });
    };
    add(c, new THREE.Vector3());
    for (const d of dirs) {
      const p = new THREE.Vector3(...d).multiplyScalar(.42); add(o, p);
      for (const s of order === 2 ? [-.045, .045] : [0]) { const off = new THREE.Vector3(0, s, 0); box.add(rod(off, p.clone().add(off), order === 2 ? .025 : .04, mat('#c9ccd2'))); }
    }
  };
  m.update = dt => { box.rotation.y += dt * .4; };
  m.readout = () => { const x = M[m.values.k]; return `Σχήμα: ${x[5]}. Γωνία δεσμών: ${x[6]}`; };
  m.changed();
  return m;
}

function circuit(g) {
  const y = .08, W = .72, D = .45;
  g.add(mesh(new THREE.BoxGeometry(1.75, .05, 1.2), mat('#f3efe4'), 0, .025));
  const wire = mat('#d9482b'), v = (x, z) => new THREE.Vector3(x, y, z);
  // ο βρόχος ξεκινά από τον αρνητικό πόλο (αριστερά) και γυρίζει στον θετικό
  const path = [v(-.2, D), v(-W, D), v(-W, -D), v(W, -D), v(W, D), v(.2, D)];
  const segs = [[0, 1], [1, 2], [2, 3], [4, 5]];
  segs.forEach(([a, b]) => g.add(rod(path[a], path[b], .014, wire)));
  g.add(rod(v(W, -D), v(W, -.13), .014, wire), rod(v(W, .15), v(W, D), .014, wire));
  const bat = new THREE.Group(); bat.position.set(0, .15, D); g.add(bat);
  const cyl = (r, h, c, x) => { const o = mesh(new THREE.CylinderGeometry(r, r, h, 28), mat(c), x); o.rotation.z = Math.PI / 2; bat.add(o); return o; };
  const neg = cyl(.1, .22, '#2b2d33', -.09), pos = cyl(.1, .16, '#e6a52a', .1); cyl(.04, .04, '#cfd2d8', .2);
  g.add(mesh(new THREE.CylinderGeometry(.09, .11, .1, 24), mat('#50545c'), 0, .1, -D));
  const glass = ball(.15, '#fff3c4', { transparent: true, opacity: .5, emissive: '#ffcf3f', emissiveIntensity: 0, depthWrite: false }); glass.position.set(0, .29, -D); g.add(glass);
  const fil = mesh(new THREE.TorusGeometry(.045, .009, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: '#555' }), 0, .26, -D); g.add(fil);
  const glow = new THREE.PointLight('#ffd766', 0, 2.5); glow.position.copy(glass.position); g.add(glow);
  g.add(mesh(new THREE.SphereGeometry(.03, 16, 12), mat('#8b9099'), W, y, .15), mesh(new THREE.SphereGeometry(.03, 16, 12), mat('#8b9099'), W, y, -.13));
  const lever = new THREE.Group(); lever.position.set(W, y, .15); g.add(lever);
  const bar = mesh(new THREE.BoxGeometry(.05, .03, .28), mat('#2f8f5b'), 0, .01, -.14); lever.add(bar);
  const L = [], pts = [...path]; let total = 0;
  for (let i = 1; i < pts.length; i++) { L.push(total); total += pts[i].distanceTo(pts[i - 1]); }
  const N = 26, el_ = Array.from({ length: N }, () => { const e = mesh(new THREE.SphereGeometry(.024, 12, 8), new THREE.MeshBasicMaterial({ color: '#1f6bff' })); g.add(e); return e; });
  let s = 0, k = 1;
  const R = 30, m = {
    parts: [
      { obj: glass, name: 'Λαμπτήρας', info: 'Μετατρέπει ηλεκτρική ενέργεια σε φως και θερμότητα. Εδώ έχει αντίσταση 30 Ω.' },
      { obj: pos, name: 'Θετικός πόλος (+)', info: 'Η συμβατική φορά του ρεύματος ξεκινά από εδώ, αντίθετα από την κίνηση των ηλεκτρονίων.' },
      { obj: neg, name: 'Αρνητικός πόλος (−)', info: 'Από εδώ ξεκινούν τα ηλεκτρόνια στο εξωτερικό κύκλωμα.' },
      { obj: bar, name: 'Διακόπτης', info: 'Όταν είναι ανοιχτός, το κύκλωμα διακόπτεται και δεν περνά ρεύμα πουθενά.' }],
    values: { on: true, V: 4.5 },
    params: [{ key: 'on', label: 'Κλειστός διακόπτης', toggle: true }, { key: 'V', label: 'Τάση μπαταρίας (V)', min: 1.5, max: 9, step: 1.5 }]
  };
  m.update = dt => {
    const I = m.values.on ? m.values.V / R : 0, q = (I / .3) ** 2;
    k += ((m.values.on ? 0 : 1) - k) * Math.min(1, dt * 12); lever.rotation.x = k * .8;
    glass.material.emissiveIntensity = Math.sqrt(q) * 1.5; glow.intensity = q * 2; fil.material.color.set(I ? '#ff8a00' : '#555');
    s = (s + dt * I * 3) % total;
    el_.forEach((e, i) => {
      const d = (s + i * total / N) % total; let j = L.length - 1; while (L[j] > d) j--;
      e.position.lerpVectors(pts[j], pts[j + 1], (d - L[j]) / pts[j].distanceTo(pts[j + 1])); e.position.y += .02;
      e.visible = !(k > .1 && j === 3 && e.position.z > -.13 && e.position.z < .15);
    });
  };
  m.readout = () => m.values.on ? `I = V / R = ${el(m.values.V)} V / 30 Ω = ${el(m.values.V / R * 1000, 0)} mA. Ισχύς: ${el(m.values.V ** 2 / R, 2)} W` : 'Ανοιχτό κύκλωμα: I = 0 mA';
  m.update(1);
  return m;
}

function gears(g) {
  const mod = .034, box = new THREE.Group(); g.add(box);
  const parts = [], m = {
    parts, values: { a: 10, b: 20 },
    params: [{ key: 'a', label: 'Δόντια κινητήριου γραναζιού', min: 8, max: 24, step: 1 }, { key: 'b', label: 'Δόντια κινούμενου γραναζιού', min: 8, max: 24, step: 1 }]
  };
  const gear = (z, c) => {
    const r = mod * z / 2, ro = r + mod * .9, ri = r - mod * 1.1, sh = new THREE.Shape(), st = 2 * Math.PI / z;
    for (let i = 0; i < z; i++) [[-.3, ri], [-.14, ro], [.14, ro], [.3, ri]].forEach(([f, q], j) => {
      const t = (i + f) * st, x = Math.cos(t) * q, y = Math.sin(t) * q; i || j ? sh.lineTo(x, y) : sh.moveTo(x, y);
    });
    const hole = new THREE.Path(); hole.absarc(0, 0, .035, 0, 2 * Math.PI, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false, curveSegments: 20 }); geo.rotateX(-Math.PI / 2);
    const o = new THREE.Group(), body = new THREE.Mesh(geo, mat(c)); body.position.y = .07; o.add(body);
    o.add(mesh(new THREE.CylinderGeometry(.018, .018, .02, 16), mat('#ffffff'), ri * .72, .175));
    const pin = mesh(new THREE.CylinderGeometry(.03, .03, .24, 20), mat('#7d838d'), 0, .12); o.add(pin); o.body = body; return o;
  };
  let A, B, a = 0;
  m.changed = () => {
    box.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); box.clear();
    const { a: za, b: zb } = m.values, d = mod * (za + zb) / 2, w = d + mod * (za + zb) / 2, x0 = -w / 2 + mod * za / 2;
    A = gear(za, '#ff5a3c'); B = gear(zb, '#ffd23f'); A.position.x = x0; B.position.x = x0 + d; box.add(A, B);
    box.add(mesh(new THREE.BoxGeometry(w + .14, .05, Math.max(za, zb) * mod + .16), mat('#e9edf6'), 0, .025));
    parts.splice(0, 9, { obj: A.body, name: 'Κινητήριο', info: 'Σε αυτό δίνουμε την κίνηση. Κάνει σταθερά 10 στροφές το λεπτό.' },
      { obj: B.body, name: 'Κινούμενο', info: 'Γυρίζει αντίστροφα από το κινητήριο. Το λευκό σημάδι βοηθά να μετράς στροφές.' });
  };
  m.update = dt => {
    a += dt * Math.PI / 3; const { a: za, b: zb } = m.values;
    A.rotation.y = a; B.rotation.y = Math.PI + Math.PI / zb - a * za / zb;
  };
  m.readout = () => { const { a: x, b: y } = m.values; return `Λόγος μετάδοσης ${y}:${x} = ${el(y / x, 2)}. Το κινούμενο κάνει ${el(10 * x / y)} στρ./λεπτό, με ${el(y / x, 2)} φορές τη ροπή`; };
  m.changed(); m.update(0);
  return m;
}

function sunflower(g) {
  const N = 420, dummy = new THREE.Object3D(), c = new THREE.Color();
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 12, 8), mat('#ffffff', { roughness: .4 }), N);
  seeds.frustumCulled = false; g.add(seeds);
  g.add(mesh(new THREE.CylinderGeometry(.86, .8, .05, 64), mat('#2c5b3a'), 0, .025));
  const top = anchor(g, 0, .33, 0), rim = anchor(g, .62, .2, .4);
  const m = {
    parts: [{ obj: top, name: 'Νεότεροι σπόροι', info: 'Οι νέοι σπόροι γεννιούνται στο κέντρο και σπρώχνουν τους παλιούς προς τα έξω.' },
      { obj: rim, name: 'Παλαιότεροι σπόροι', info: 'Μέτρα τις σπείρες προς τις δύο κατευθύνσεις: στη χρυσή γωνία βγαίνουν αριθμοί Fibonacci.' }],
    values: { d: 137.5 }, params: [{ key: 'd', label: 'Γωνία ανάμεσα σε διαδοχικούς σπόρους (°)', min: 120, max: 150, step: .1 }]
  };
  m.changed = () => {
    for (let i = 0; i < N; i++) {
      const r = .8 * Math.sqrt((i + .5) / N), t = i * m.values.d * Math.PI / 180;
      dummy.position.set(Math.cos(t) * r, .06 + .22 * (1 - (r / .8) ** 2), -Math.sin(t) * r); dummy.scale.setScalar(.65 + .5 * r); dummy.updateMatrix();
      seeds.setMatrixAt(i, dummy.matrix); seeds.setColorAt(i, c.setHSL(.03 + .11 * (r / .8), .95, .3 + .28 * (r / .8)));
    }
    seeds.instanceMatrix.needsUpdate = true; seeds.instanceColor.needsUpdate = true; seeds.computeBoundingSphere();
  };
  m.update = () => {};
  m.readout = () => { const d = m.values.d; return Math.abs(d - 137.5) < .06 ? '137,5° είναι η χρυσή γωνία: οι σπόροι γεμίζουν τον χώρο χωρίς κενά' : `${el(d)}°: ψάξε πού ανοίγουν κενά και πού σχηματίζονται ακτίνες`; };
  m.changed();
  return m;
}

function cube(g) {
  const E = .42, box = new THREE.Group(); g.add(box);
  const col = ['#ff5a3c', '#ffd23f', '#2fb7a3', '#3d6bff', '#ff8fb0', '#f4f4f0'];
  const face = c => { const o = new THREE.Group(), geo = new THREE.BoxGeometry(E * .985, .014, E * .985), b = new THREE.Mesh(geo, mat(c)); o.add(b, new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#1b2140' }))); o.body = b; return o; };
  const base = face(col[0]); base.position.y = .01; box.add(base);
  const hinge = (parent, px, pz, fx, fz, c, axis, sign) => {
    const p = new THREE.Group(); p.position.set(px, 0, pz); parent.add(p);
    const f = face(c); f.position.set(fx, 0, fz); p.add(f); return { p, f, axis, sign };
  };
  const h = E / 2, H = [hinge(base, 0, -h, 0, -h, col[1], 'x', 1), hinge(base, 0, h, 0, h, col[2], 'x', -1), hinge(base, h, 0, h, 0, col[3], 'z', 1), hinge(base, -h, 0, -h, 0, col[4], 'z', -1)];
  H.push(hinge(H[0].p, 0, -E, 0, -h, col[5], 'x', 1));
  const m = {
    parts: [{ obj: base.body, name: 'Βάση', info: 'Κάθε έδρα του κύβου είναι τετράγωνο με εμβαδόν α².' }, { obj: H[4].f.body, name: 'Καπάκι', info: 'Ποια έδρα θα βρεθεί απέναντί του όταν κλείσει ο κύβος;' },
      { obj: H[2].f.body, name: 'Παράπλευρη έδρα', info: 'Ο κύβος έχει 4 παράπλευρες έδρες και 2 βάσεις.' }],
    values: { f: 35, e: 5 }, params: [{ key: 'f', label: 'Δίπλωμα (%)', min: 0, max: 100, step: 1 }, { key: 'e', label: 'Ακμή α (cm)', min: 1, max: 6, step: 1 }]
  };
  m.changed = () => { const t = m.values.f / 100 * Math.PI / 2; for (const q of H) q.p.rotation[q.axis] = q.sign * t; box.scale.setScalar(m.values.e / 5); box.position.z = (1 - m.values.f / 100) * E / 2 * m.values.e / 5; };
  m.update = () => {};
  m.readout = () => { const e = m.values.e; return `Επιφάνεια 6α² = ${6 * e * e} cm². Όγκος α³ = ${e ** 3} cm³`; };
  m.changed();
  return m;
}

// Βάζει οποιοδήποτε μοντέλο glTF πάνω στην κάρτα, σε λογικό μέγεθος
function place(g, gltf, turn) {
  const o = new THREE.Group(), drop = []; o.add(gltf.scene); if (turn) o.quaternion.fromArray(turn).normalize(); o.traverse(x => { if (x.isLight || x.isCamera) drop.push(x); }); drop.forEach(x => x.removeFromParent());
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), k = 1.3 / (Math.max(s.x, s.y, s.z) || 1), c = b.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); o.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); w.add(o); w.scale.setScalar(k); g.add(w);
  const mix = gltf.animations.length ? new THREE.AnimationMixer(o) : null; gltf.animations.forEach(a => mix.clipAction(a).play());
  const m = { parts: [], values: { r: 0 }, params: [{ key: 'r', label: 'Περιστροφή (στροφές/λεπτό)', min: 0, max: 20, step: 1 }], readout: () => '' };
  m.update = dt => { mix?.update(dt); w.rotation.y += dt * m.values.r * Math.PI / 30; };
  return m;
}
let draco; const loader = async () => {
  const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js')]);
  draco ??= new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/libs/draco/gltf/');
  return new GLTFLoader().setDRACOLoader(draco);
};

// Μοντέλο GLB του εκπαιδευτικού, σε base64
async function custom(g, lesson) {
  const buf = Uint8Array.from(atob(lesson.glb), c => c.charCodeAt(0)).buffer, L = await loader();
  // Ο TextureLoader διαβάζει υφές blob: ακόμη και όπου η σελίδα απαγορεύει fetch
  const keep = self.createImageBitmap; let gltf;
  try { self.createImageBitmap = undefined; gltf = await L.parseAsync(buf, ''); } finally { self.createImageBitmap = keep; }
  return place(g, gltf, lesson.r);
}

// Δωρεάν μοντέλο. lesson.src = { h: πηγή, u: διαδρομή αρχείου, id, by: δημιουργός, n: όνομα, li: άδεια, r: στροφή για να στέκεται όρθιο }
export const SOURCES = {
  icosa: ['Icosa Gallery', 'https://s3.us-east-005.backblazeb2.com/icosa-gallery/', id => 'https://icosa.gallery/view/' + id],
  si: ['Smithsonian 3D', 'https://3d-api.si.edu/content/document/3d_package:', id => 'https://3d-api.si.edu/voyager/3d_package:' + id],
  nasa: ['NASA 3D', 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models/', id => 'https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/' + id]
};
async function gallery(g, lesson) {
  const s = lesson.src, [name, base, page] = SOURCES[s.h || 'icosa'];
  const m = place(g, await (await loader()).loadAsync(base + s.u.split('/').map(encodeURIComponent).join('/')), s.r);
  m.credit = { text: `Μοντέλο: «${s.n}» από ${s.by}, ${s.li}` + (s.h === 'si' ? '' : ', ' + name), url: page(s.id.split('/').map(encodeURIComponent).join('/')) };
  return m;
}

// Πίνακας που στέκεται πάνω στην κάρτα, για κείμενο, ιστοσελίδες και βίντεο
export const httpsUrl = u => { try { const x = new URL(String(u).trim()); return x.protocol === 'https:' ? x : null; } catch { return null; } };
function board(g, draw, w = 1.4, h = .9) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = new THREE.Group(), face = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), 0, 0, .022);
  p.add(mesh(new THREE.BoxGeometry(w + .05, h + .05, .04), mat('#141a3a')), face); p.rotation.x = -.45; p.position.set(0, h / 2 * Math.cos(.45) + .05, 0); g.add(p);
  return { parts: [], values: {}, params: [], update() { }, readout: () => '', face, board: p };
}
function lines(x, text, width) { const out = []; for (const para of text.split('\n')) { let s = ''; for (const w of para.split(' ')) { if (s && x.measureText(s + ' ' + w).width > width) { out.push(s); s = w; } else s = s ? s + ' ' + w : w; } out.push(s); } return out; }
const type = (x, size, weight) => x.font = `${weight} ${size}px Commissioner,system-ui,sans-serif`;
function textBoard(g, l) {
  return board(g, (x, W, H) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffd23f'; x.fillRect(0, 0, W, 130); x.fillStyle = '#141a3a'; type(x, 56, 700); x.fillText(l.title || '', 48, 86, W - 96);
    let size = 60, L; do { size -= 4; type(x, size, 400); L = lines(x, l.text || '', W - 96); } while (size > 24 && L.length * size * 1.35 > H - 190); L.forEach((s, i) => x.fillText(s, 48, 190 + size * .6 + i * size * 1.35));
  });
}
function cover(title, sub, play) {
  return (x, W, H) => {
    x.fillStyle = '#2438c9'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; type(x, 60, 700); lines(x, title || '', W - 120).slice(0, 2).forEach((s, i) => x.fillText(s, W / 2, 110 + i * 70, W - 80));
    if (play) { x.fillStyle = '#d93a1c'; x.beginPath(); x.arc(W / 2, H * .58, 105, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W / 2 - 34, H * .58 - 56); x.lineTo(W / 2 - 34, H * .58 + 56); x.lineTo(W / 2 + 62, H * .58); x.fill(); }
    else { x.fillStyle = '#ffd23f'; x.fillRect(W / 2 - 260, H * .52, 520, 110); x.fillStyle = '#141a3a'; type(x, 46, 700); x.fillText('Πάτησε για άνοιγμα', W / 2, H * .52 + 71); }
    x.fillStyle = '#fff'; type(x, 38, 400); x.fillText(sub, W / 2, H - 42, W - 80);
  };
}
function webBoard(g, l) {
  const u = httpsUrl(l.url), m = board(g, cover(l.title, u ? u.hostname.replace(/^www\./, '') : 'Λείπει η διεύθυνση', false));
  if (u) m.act = { label: 'Άνοιγμα ιστοσελίδας', link: u.href }; return m;
}
function videoBoard(g, l) {
  const u = httpsUrl(l.url); if (!u) return board(g, cover(l.title, 'Λείπει η διεύθυνση', true));
  const yt = /(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/.exec(u.href), vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u.href), label = 'Αναπαραγωγή βίντεο';
  if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(u.hostname) && yt || /(^|\.)vimeo\.com$/.test(u.hostname) && vm) {
    const m = board(g, cover(l.title, yt ? 'YouTube' : 'Vimeo', true)); m.act = { label, frame: yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&playsinline=1&rel=0` : `https://player.vimeo.com/video/${vm[1]}?autoplay=1` }; return m;
  }
  // Αρχείο βίντεο: παίζει πάνω στον πίνακα. Αν ο διακομιστής δεν το επιτρέπει, ανοίγει σε κανονικό παίκτη.
  const m = board(g, cover(l.title, u.hostname, true)), v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.playsInline = true; v.loop = true; v.preload = 'metadata'; m.act = { label, file: u.href };
  v.onloadeddata = () => { m.ready = true; }; v.src = u.href;
  m.act.toggle = () => {
    if (!m.ready && v.error) return false;
    if (!m.tex) { m.tex = new THREE.VideoTexture(v); m.tex.colorSpace = THREE.SRGBColorSpace; const k = m.face.material; v.play().then(() => { k.map = m.tex; k.needsUpdate = true; }, () => { }); } else v.paused ? v.play().catch(() => { }) : v.pause();
    return true;
  };
  m.dispose = () => { v.pause(); v.removeAttribute('src'); v.load(); m.tex?.dispose(); }; return m;
}

export const MODELS = {
  solar: ['3D: Ηλιακό σύστημα', solar], molecule: ['3D: Μόρια', molecule], circuit: ['3D: Ηλεκτρικό κύκλωμα', circuit],
  gears: ['3D: Γρανάζια', gears], sunflower: ['3D: Σπείρες ηλιοτρόπιου', sunflower], cube: ['3D: Ανάπτυγμα κύβου', cube], text: ['Κείμενο', textBoard], web: ['Ιστοσελίδα', webBoard], video: ['Βίντεο', videoBoard], gallery: ['3D: Δωρεάν μοντέλο από αναζήτηση', gallery], custom: ['3D: Δικό μου αρχείο GLB', custom]
};
