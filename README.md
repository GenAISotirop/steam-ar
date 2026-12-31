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

Άνοιξε το `studio/`, φτιάξε τα μαθήματα, πάτησε «Λήψη εφαρμογής μαθητών» και αντικατάστησε το `index.html` με το αρχείο που κατέβηκε.

Η κάμερα χρειάζεται https. Για τοπική δοκιμή: `python3 -m http.server` και `http://localhost:8000`.

Βιβλιοθήκες (MIT, από το jsDelivr): [three.js](https://threejs.org) 0.180.0, [js-aruco2](https://github.com/damianofalcioni/js-aruco2) 2.0.0.
