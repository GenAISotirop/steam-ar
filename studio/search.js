// Αναζήτηση ελεύθερων μοντέλων στην Icosa Gallery (διάδοχος του Google Poly). Δεν χρειάζεται κλειδί.
import { GALLERY } from './models.js';

// Τα ονόματα των μοντέλων είναι κυρίως αγγλικά. Το «!λέξη» αποκλείει άσχετα αποτελέσματα.
const W = `καρδια heart|εγκεφαλος brain|κυτταρο cell !phone !jail|σκελετος skeleton !key|κρανιο skull|ματι eye|πνευμονες lung|δοντι tooth|χερι hand|dna dna|ιος virus|βακτηριο bacteria|νευρωνας neuron|μοριο molecule|ατομο atom
δεινοσαυρος dinosaur|τυραννοσαυρος rex|απολιθωμα fossil|ηφαιστειο volcano|βουνο mountain|ποταμι river|νησι island|συννεφο cloud|κρυσταλλος crystal|πετρωμα rock|βραχος rock|γη earth|σεληνη moon|φεγγαρι moon|αρης mars|πλανητης planet|κρονος saturn|ηλιος sun !glasses|αστροναυτης astronaut|πυραυλος rocket|δορυφορος satellite|διαστημοπλοιο spaceship|τηλεσκοπιο telescope|μικροσκοπιο microscope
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

export async function search(query, page) {
  const t = query.split(/\s+/).filter(w => w && !/^(το|τη|την|του|της|των|ο|η|οι|τα|και|με|σε)$/i.test(w)).map(toEnglish), known = !t.includes(null), all = t.filter(Boolean).join(' ').split(' ').filter(Boolean);
  const en = all.filter(w => w[0] !== '!').join(' '), not = all.filter(w => w[0] === '!').map(w => w.slice(1)); if (!en) return { hits: [], next: null, en, known: false };
  const p = new URLSearchParams([['keywords', en], ['format', 'GLTF2'], ['format', '-TILT'], ['license', 'REMIXABLE'], ['triangleCountMax', 60000], ['orderBy', 'BEST'], ['pageSize', 12]]); if (page) p.set('pageToken', page);
  const r = await fetch('https://api.icosa.gallery/v1/assets?' + p); if (!r.ok) throw Error(r.status); const d = await r.json();
  const hits = d.assets.flatMap(a => {
    const f = a.formats.filter(f => ['GLTF2', 'GLB'].includes(f.formatType) && f.root?.url?.startsWith(GALLERY)).sort((x, y) => y.isPreferredForGalleryViewer - x.isPreferredForGalleryViewer)[0], n = a.displayName || en;
    return f && !not.some(w => n.toLowerCase().includes(w)) ? [{ thumb: a.thumbnail?.url || '', src: { u: decodeURI(f.root.url.slice(GALLERY.length)), id: a.assetId, by: a.authorName || 'άγνωστο', n, li: LIC(a) } }] : [];
  });
  return { hits, next: d.nextPageToken || null, en, known };
}
