# Εργαστήριο STEAM AR

Μαθήματα επαυξημένης πραγματικότητας για την τάξη, χωρίς εγκατάσταση. Ο μαθητής σημαδεύει μια τυπωμένη κάρτα με την κάμερα και πάνω της εμφανίζεται διαδραστικό τρισδιάστατο μοντέλο.

| Αρχείο | Τι είναι |
| --- | --- |
| `index.html` | Η εφαρμογή των μαθητών, με έξι μαθήματα |
| `studio/` | Το εργαλείο του εκπαιδευτικού και ο κώδικας |
| `kartes-ar.pdf` | Οι κάρτες για εκτύπωση |

## Χρήση σε άλλη σελίδα

```html
<iframe src="https://genaisotirop.github.io/steam-ar/#gears"
  allow="camera; fullscreen" title="Μαθήματα AR"
  style="width:100%;height:900px;border:0"></iframe>
```

Μαθήματα: `solar`, `molecule`, `circuit`, `gears`, `sunflower`, `cube`.

## Δικά σου μαθήματα

Άνοιξε το `studio/` και φτιάξε ένα μάθημα. Για το μοντέλο κάνε αναζήτηση στα δωρεάν ή ανέβασε δικό σου GLB. Το «QR για μαθητές» βγάζει φύλλο με το QR και την κάρτα: όλο το μάθημα βρίσκεται μέσα στο link, χωρίς διακομιστή.

Κάθε μάθημα έχει έως 12 στάδια. Ένα στάδιο δείχνει πάνω στην κάρτα 3D μοντέλο, κείμενο, ιστοσελίδα ή βίντεο (YouTube, Vimeo ή αρχείο https). Τα events συνδέουν ένα trigger, όπως το πάτημα του μοντέλου ή μια σωστή απάντηση, με σειρά από ενέργειες. Οι τύποι τους ορίζονται στο `studio/events.js`.

Για να αλλάξεις τα μαθήματα της αρχικής σελίδας, πάτησε «Λήψη εφαρμογής μαθητών» και αντικατάστησε το `index.html` με το αρχείο που κατέβηκε.

Η κάμερα χρειάζεται https. Για τοπική δοκιμή: `python3 -m http.server` και `http://localhost:8000`.

Βιβλιοθήκες (MIT, από το jsDelivr): [three.js](https://threejs.org) 0.180.0, [js-aruco2](https://github.com/damianofalcioni/js-aruco2) 2.0.0, [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4.

Δωρεάν μοντέλα: [Icosa Gallery](https://icosa.gallery), με άδειες CC BY ή CC0, και [Smithsonian 3D](https://3d.si.edu), με τους [όρους χρήσης](https://www.si.edu/termsofuse) του μουσείου. Τα μοντέλα [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) είναι ελεύθερα, σύμφωνα με τις [οδηγίες χρήσης](https://www.nasa.gov/nasa-brand-center/images-and-media) της NASA. Ο κατάλογός τους είναι στο `studio/nasa.json`. Το όνομα του δημιουργού εμφανίζεται σε κάθε μάθημα.
