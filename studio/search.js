// Αναζήτηση δωρεάν μοντέλων, χωρίς κλειδί: Icosa Gallery (διάδοχος του Google Poly) Smithsonian 3D και NASA 3D Resources.
import { SOURCES } from './models.js';
const GALLERY = SOURCES.icosa[1], SI = SOURCES.si[1];

// Τα ονόματα των μοντέλων είναι κυρίως αγγλικά. Το «!λέξη» αποκλείει άσχετα αποτελέσματα.
const W = `καρδια heart|εγκεφαλος brain|κυτταρο cell !phone !jail|σκελετος skeleton !key|κρανιο skull|ματι eye|πνευμονες lung|δοντι tooth|χερι hand|dna dna|ιος virus|βακτηριο bacteria|νευρωνας neuron|μοριο molecule|ατομο atom
δεινοσαυρος dinosaur|τυραννοσαυρος tyrannosaurus|τρικερατωψ triceratops|μαμουθ mammoth|απολλων apollo|σεληνακατος lunar|απολιθωμα fossil|ηφαιστειο volcano|βουνο mountain|ποταμι river|νησι island|συννεφο cloud|κρυσταλλος crystal|πετρωμα rock|βραχος rock|γη earth|σεληνη moon|φεγγαρι moon|αρης mars|πλανητης planet|κρονος saturn|ηλιος sun !glasses|αστροναυτης astronaut|πυραυλος rocket|ροβερ rover|στολη suit|σταθμος station|διαστημα space|λεωφορειο shuttle|κεραια antenna|αστεροειδης asteroid|κομητης comet|αστερι star|δορυφορος satellite|διαστημοπλοιο spaceship|τηλεσκοπιο telescope|μικροσκοπιο microscope
λουλουδι flower|φυτο plant|δεντρο tree|ηλιοτροπιο sunflower|μανιταρι mushroom|φυλλο leaf|κακτος cactus|ζωο animal|γατα cat|σκυλος dog|αλογο horse|λιονταρι lion|ελεφαντας elephant|καμηλοπαρδαλη giraffe|αρκουδα bear|πουλι bird|αετος eagle|πιγκουινος penguin|ψαρι fish|καρχαριας shark|φαλαινα whale|δελφινι dolphin|χελωνα turtle|βατραχος frog|φιδι snake|πεταλουδα butterfly|μελισσα bee|μυρμηγκι ant|αραχνη spider|χταποδι octopus|κοραλλι coral
ναος temple|παρθενωνας parthenon|αρχαιος greek|ελληνικος greek|κιονας column|αγαλμα statue|αγγειο vase|αμφορεας amphora|πυραμιδα pyramid|καστρο castle|γεφυρα bridge|πυργος tower|σπιτι house|σχολειο school|εκκλησια church|ανεμομυλος windmill|φαρος lighthouse|πολη city|στεφανι wreath|ασπιδα shield|κρανος helmet|σπαθι sword
ρομποτ robot|υπολογιστης computer|γραναζι gear|μηχανη engine|μηχανημα machine|αυτοκινητο car|τρενο train|αεροπλανο airplane|ελικοπτερο helicopter|πλοιο ship|καραβι ship|ποδηλατο bicycle|φορτηγο truck|γερανος crane|μπαταρια battery|λαμπα lamp|ανεμογεννητρια turbine|drone drone|ρολοι clock|τηλεφωνο phone|καμερα camera|εργαλειο tool|σφυρι hammer
κυβος cube|σφαιρα sphere|κωνος cone|κυλινδρος cylinder|πολυεδρο polyhedron|σπειρα spiral|κιθαρα guitar|πιανο piano|βιολι violin|τυμπανο drum|τρομπετα trumpet|μουσικη music|ζωγραφικη painting|βιβλιο book|μολυβι pencil|γλυπτο sculpture|μασκα mask
μηλο apple|πορτοκαλι orange|μπανανα banana|ψωμι bread|τυρι cheese|καροτο carrot|ντοματα tomato|φαγητο food|φρουτο fruit|λαχανικο vegetable|νερο water|φωτια fire|καρεκλα chair|τραπεζι table|μπαλα ball|ανθρωπος human|αμυγδαλο almond|ελια olive|ορυχειο mine|φραγμα dam|εργοστασιο factory`;
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
const DIC = W.split(/[|\n]/).map(x => { const i = x.indexOf(' '); return [plain(x.slice(0, i)), x.slice(i + 1)]; });
export const TOPICS = ['Καρδιά', 'Δεινόσαυρος', 'Ηφαίστειο', 'Ναός', 'Ρομπότ', 'Πύραυλος', 'Γέφυρα', 'Μικροσκόπιο'];

// Επιστρέφει αγγλικούς όρους ή null για άγνωστη ελληνική λέξη. Δέχεται πληθυντικό και άλλες πτώσεις.
export function toEnglish(word) {
  const w = plain(word); if (!/[α-ω]/.test(w)) return w;
  const hit = DIC.find(d => d[0] === w); if (hit) return hit[1];
  const near = DIC.map(d => { let n = 0; while (n < w.length && d[0][n] === w[n]) n++; return [n, d]; }).filter(([n, d]) => n >= 3 && d[0].length - n <= 2 && w.length - n <= 3).sort((a, b) => b[0] - a[0] || a[1][0].length - b[1][0].length)[0];
  return near ? near[1][1] : null;
}
const LIC = a => a.license === 'CREATIVE_COMMONS_0' ? 'CC0' : `CC BY ${a.licenseVersion || ''}`.trim();

export async function search(query, page, source = 'icosa') {
  const t = query.split(/\s+/).filter(w => w && !/^(το|τη|την|του|της|των|ο|η|οι|τα|και|με|σε)$/i.test(w)).map(toEnglish), known = !t.includes(null), all = t.filter(Boolean).join(' ').split(' ').filter(Boolean);
  const en = all.filter(w => w[0] !== '!').join(' '), not = all.filter(w => w[0] === '!').map(w => w.slice(1)); if (!en) return { hits: [], next: null, en, known: false };
  if (source === 'si') return { ...await museum(en, +page || 0), en, known };
  if (source === 'nasa') return { ...await nasa(en, +page || 0), en, known };
  const p = new URLSearchParams([['keywords', en], ['format', 'GLTF2'], ['format', '-TILT'], ['license', 'REMIXABLE'], ['triangleCountMax', 60000], ['orderBy', 'BEST'], ['pageSize', 12]]); if (page) p.set('pageToken', page);
  const r = await fetch('https://api.icosa.gallery/v1/assets?' + p); if (!r.ok) throw Error(r.status); const d = await r.json();
  const hits = d.assets.flatMap(a => {
    const f = a.formats.filter(f => ['GLTF2', 'GLB'].includes(f.formatType) && f.root?.url?.startsWith(GALLERY)).sort((x, y) => y.isPreferredForGalleryViewer - x.isPreferredForGalleryViewer)[0], n = a.displayName || en;
    return f && !not.some(w => n.toLowerCase().includes(w)) ? [{ thumb: a.thumbnail?.url || '', src: { h: 'icosa', u: decodeURI(f.root.url.slice(GALLERY.length)), id: a.assetId, by: a.authorName || 'άγνωστο', n, li: LIC(a) } }] : [];
  });
  return { hits, next: d.nextPageToken || null, en, known };
}

// Το Smithsonian δίνει μία γραμμή ανά αρχείο, οπότε ομαδοποιούμε ανά έκθεμα. Κρατάμε μόνο όσα το μουσείο δίνει και για λήψη.
async function museum(q, start) {
  const n = 200, p = new URLSearchParams({ q, file_type: 'glb', rows: n, start }), r = await fetch('https://3d-api.si.edu/api/v1.0/content/file/search?' + p); if (!r.ok) throw Error(r.status);
  const d = await r.json(), M = new Map(), hits = []; for (const x of d.rows ?? []) { const k = x.content.model_url; M.has(k) || M.set(k, []); M.get(k).push(x); }
  for (const [k, v] of M) {
    const web = q => v.filter(x => x.content.usage === 'Web3D' && x.content.quality === q && x.content.uri.startsWith(SI)), f = [web('Low'), web('Thumb')].find(x => x.length);
    if (f?.length !== 1 || !v.some(x => x.content.usage === 'Download3D')) continue;
    const u = f[0].content.uri, name = new DOMParser().parseFromString(v[0].title || '', 'text/html').body.textContent.trim() || q, id = k.replace('3d_package:', '');
    hits.push({ thumb: u.replace(/-\d+k[^/]*$/, '-image-thumb.jpg'), doc: SI + id + '/document.json', src: { h: 'si', u: u.slice(SI.length), id, by: 'Smithsonian Institution', n: name, li: 'όροι χρήσης Smithsonian' } });
  }
  return { hits, next: start + n < d.rowCount ? String(start + n) : null };
}
// Η στροφή που δίνει το μουσείο, για να στέκεται το έκθεμα όρθιο
export async function museumTurn(doc) { const r = (await (await fetch(doc)).json()).models?.[0]?.rotation; return Array.isArray(r) && r.length === 4 ? r.map(x => +(+x).toFixed(3)) : null; }
// Μερικές μικρογραφίες έχουν άλλο όνομα, που γράφεται στο document.json του εκθέματος
export async function museumThumb(doc) {
  const d = await (await fetch(doc)).json(), i = d.metas?.flatMap(m => m.images ?? []).find(i => i.quality === 'Thumb'); return i ? doc.replace('document.json', encodeURIComponent(i.uri)) : null;
}

// Η NASA δεν έχει API αναζήτησης. Το nasa.json είναι κατάλογος των GLB του αποθετηρίου της, έως 8 MB το καθένα.
let cat; async function nasa(q, start) {
  cat ??= await fetch('nasa.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  const words = q.toLowerCase().split(' ').filter(w => w !== 'space'), path = p => SOURCES.nasa[1] + p.split('/').map(encodeURIComponent).join('/'), n = 12;
  const all = cat.items.filter(([name, , , tags]) => words.every(w => (' ' + name + ' ' + tags).toLowerCase().includes(w)));
  return { hits: all.slice(start, start + n).map(([name, u, img]) => ({ thumb: path(img), src: { h: 'nasa', u, id: u.slice(0, u.lastIndexOf('/')), by: 'NASA', n: name, li: 'ελεύθερο υλικό' } })), next: start + n < all.length ? String(start + n) : null };
}

// Άλλες δωρεάν βιβλιοθήκες, που ανοίγουν σε νέα καρτέλα με την ίδια αναζήτηση
export const ELSEWHERE = [
  ['Poly Pizza', q => 'https://poly.pizza/' + (q ? 'search/' + encodeURIComponent(q) : '')],
  ['Sketchfab', q => 'https://sketchfab.com/search?features=downloadable&type=models' + (q ? '&q=' + encodeURIComponent(q) : '')]
];
export const english = q => q.split(/\s+/).filter(Boolean).map(toEnglish).filter(Boolean).join(' ').split(' ').filter(w => w && w[0] !== '!').join(' ');
