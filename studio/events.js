// Events: ένα trigger ξεκινά μια σειρά από ενέργειες, που εκτελούνται με τη σειρά.
// lesson.ev = [{ w: trigger, v: τιμή, d: [[ενέργεια, τιμή], ...] }]
// Τύπος τιμής: null, 'text' ή [ελάχιστο, μέγιστο, αρχική, βήμα]
export const TRIGGERS = {
  show: ['εμφανιστεί το μοντέλο', null], card: ['αναγνωριστεί η κάρτα', null], tap: ['πατηθεί το μοντέλο ή ο πίνακας', null], part: ['πατηθεί το μέρος', 'part'],
  time: ['περάσουν δευτερόλεπτα', [1, 600, 10, 1]], right: ['δοθεί σωστή απάντηση', null], wrong: ['δοθεί λάθος απάντηση', null]
};
export const ACTIONS = {
  say: ['Δείξε μήνυμα', 'text'], speak: ['Διάβασε δυνατά', 'text'], sound: ['Παίξε ήχο', null], spin: ['Γύρισε το μοντέλο (στροφές)', [-10, 10, 1, .25]],
  size: ['Άλλαξε μέγεθος (%)', [20, 300, 150, 10]], jump: ['Αναπήδηση', null], hide: ['Κρύψε το μοντέλο', null], reveal: ['Εμφάνισε το μοντέλο', null],
  party: ['Κομφετί', null], next: ['Πήγαινε στο επόμενο στάδιο', null], stage: ['Πήγαινε στο στάδιο', [1, 12, 1, 1]], wait: ['Περίμενε (δευτερόλεπτα)', [.5, 60, 2, .5]]
};
const fit = (kind, v) => Array.isArray(kind) ? Math.min(kind[1], Math.max(kind[0], Number.isFinite(+v) ? +v : kind[2])) : kind ? String(v ?? '').slice(0, 300) : null;
// Κρατά μόνο γνωστά triggers και ενέργειες, με τιμές μέσα στα όρια
export const cleanEvents = ev => (Array.isArray(ev) ? ev : []).slice(0, 12).filter(e => e && Object.hasOwn(TRIGGERS, e.w)).map(e => ({
  w: e.w, v: fit(TRIGGERS[e.w][1], e.v), d: (Array.isArray(e.d) ? e.d : []).slice(0, 12).filter(a => Array.isArray(a) && Object.hasOwn(ACTIONS, a[0])).map(([a, v]) => [a, fit(ACTIONS[a][1], v)])
}));
