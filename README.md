# ΝΓΣ Άρτεμις '78 – Ιστοσελίδα κολυμβητικού τμήματος

Μέλοι Ομάδας:
 - it2023017 Αλέξανδρος Ζόγκας 
 - it2023130 Αλέξανδρος Δρακής

Εργασία για το μάθημα «Αξιολόγηση Συστημάτων και Διεπαφών».

Στατική ιστοσελίδα (HTML, CSS, JavaScript χωρίς framework) για τον Ναυταθλητικό Γυμναστικό Σύλλογο Άρτεμις '78 (Νίκαια), με βάση το https://www.artemis78.gr/. Ο επισκέπτης βλέπει τον σύλλογο, τα δικαιολογητικά εγγραφής, το πρόγραμμα των τμημάτων και τα στοιχεία επικοινωνίας. Η εγγραφή **δεν** γίνεται μέσα από το site: η σελίδα απλώς λέει τι χρειάζεται και πού να πάει.

## Σελίδες

| Αρχείο | Τι δείχνει |
|---|---|
| `index.html` | Αρχική: hero με φωτογραφίες που εναλλάσσονται, κουμπιά «Κάνε εγγραφή» / «Δες το πρόγραμμα», και οι χορηγοί σε κάρτες |
| `register.html` | Εγγραφή σε δύο βήματα: (1) δικαιολογητικά (ιατρική βεβαίωση, ταυτότητα γονέα, φωτογραφία, αίτηση), (2) γραμματεία στο κολυμβητήριο «Ο Πλάτων», με χάρτη Google |
| `schedule.html` | Τα τέσσερα τμήματα με ηλικίες, μέρες και ώρες: Μικρή Πισίνα (5–7), Ακαδημίες Μεγάλης Πισίνας (8–11), Προαγωνιστική (12–13), Αγωνιστική (14+), και πλαίσιο που οδηγεί στην επικοινωνία |
| `contact.html` | Στοιχεία επικοινωνίας, χάρτης και φόρμα μηνύματος |

## Δομή αρχείων

```
├── index.html, register.html, schedule.html, contact.html
├── css/
│   ├── style.css            # κεντρικό αρχείο, μόνο @import (η σειρά μετράει)
│   ├── variables.css        # χρώματα και μεταβλητές (--navy, --blue, --cyan, --header-h …)
│   ├── reset.css
│   ├── layout.css           # header, μενού κινητού, footer, container, page hero
│   ├── component/           # button, card, badge, form
│   └── page/                # home, registration, schedule, contact
├── js/
│   ├── data/site-config.js  # αντικείμενο SITE: όνομα, διεύθυνση, τηλέφωνο, email
│   ├── header.js            # <site-header>: λογότυπο, μενού, ενεργό link, άνοιγμα/κλείσιμο μενού (και με Esc)
│   ├── footer.js            # <site-footer>: υποσέλιδο με τα στοιχεία του SITE
│   └── tabs.js              # τονίζει το ενεργό tab σε λίστα .tabs
└── assets/                  # λογότυπα, φωτογραφίες hero (slides/), χορηγοί (sponsoring/), favicon (tab/)
```

### Πώς δουλεύουν κεφαλίδα και υποσέλιδο

Η κεφαλίδα και το υποσέλιδο είναι custom elements (`<site-header>`, `<site-footer>`), ώστε να γράφονται μία φορά και να μπαίνουν σε κάθε σελίδα. Παίρνουν τα στοιχεία του συλλόγου από το `SITE` στο `js/data/site-config.js`. Γι' αυτό κάθε σελίδα φορτώνει πρώτα το `site-config.js` και μετά τα `header.js` και `footer.js`. Για να αλλάξει το τηλέφωνο ή το email, αρκεί να αλλάξει εκεί.

### CSS

- Όλες οι σελίδες φορτώνουν το `css/style.css`, που κάνει import τα `variables`, `reset`, `layout`, `page/home`, `component/button` και `page/registration`.
- Τα `schedule.html` και `contact.html` φορτώνουν επιπλέον το δικό τους `css/page/*.css`, που κάνει import τα `card`, `form` και `badge`.
- Τα εικονίδια έρχονται από το [Remix Icon](https://remixicon.com/) μέσω CDN.

## Εκτέλεση

Δεν χρειάζεται εγκατάσταση. Επειδή τα `css/page/schedule.css` και `css/page/contact.css` κάνουν import με απόλυτη διαδρομή (`/css/component/...`), το site πρέπει να σερβιριστεί από τον φάκελο του project και όχι να ανοιχτεί ως αρχείο (`file://`):

```bash
python3 -m http.server 8000
# μετά: http://localhost:8000/
```

(ή με το Live Server του VS Code)

## Εκκρεμότητες

- **Συμπλήρωμα στοιχείων**: υπάρχουν ακόμη placeholders: `[ΤΗΛΕΦΩΝΟ]`, `[EMAIL]`, `[ΗΜΕΡΕΣ & ΩΡΕΣ ΓΡΑΜΜΑΤΕΙΑΣ]`, `[ΟΔΟΣ & ΑΡΙΘΜΟΣ]` (contact, register), `[ΩΡΑ]` στην Αγωνιστική (schedule), `[Λίγα λόγια για τον χορηγό]` και links `href="#"` στους χορηγούς (index).
- **Σελίδες που λείπουν**: το μενού δείχνει σε `about.html` («Ο σύλλογος») και `blog.html`, που δεν υπάρχουν ακόμη.
- **Υποσέλιδο**: τα `schedule.html` και `contact.html` έχουν γραμμένο με το χέρι το παλιό υποσέλιδο αντί για `<site-footer>`.
- **Φόρμα επικοινωνίας**: έχει `action="#"` και δεν στέλνει πουθενά. Χρειάζεται backend ή υπηρεσία τύπου Formspree.
- **Badge στις άλλες σελίδες**: το `badge.css` φορτώνεται μόνο στα `schedule.html` και `contact.html`, ενώ η κλάση `badge` χρησιμοποιείται και στην αρχική.
- **`tabs.js`**: φορτώνεται σε όλες τις σελίδες, αλλά καμία σελίδα δεν έχει ακόμη `.tabs`.
- **Charset**: στο `index.html` λείπει το `<meta charset="UTF-8">`.
- **Αχρησιμοποίητα αρχεία**: `assets/image.png`, `assets/more/artemis-logo-square.png`, `assets/slides/paidi.webp`.

## Επόμενο βήμα (σχεδιασμένο, δεν έχει υλοποιηθεί)

Η ιδέα είναι να προστεθεί backend σε Flask + SQLite, ώστε ένας **διαχειριστής (admin)** να συνδέεται και να προσθέτει, να αλλάζει ή να σβήνει προγράμματα, και το `schedule.html` να τα φορτώνει από το API αντί να είναι γραμμένα στο HTML. Οι επισκέπτες δεν θα έχουν λογαριασμό. Τα prompts για την υλοποίηση είναι στο [prompts.md](prompts.md).

Νέα αρχεία: `server.py`, `create_admin.py`, `login.html`, `admin.html`, `account.js`, `app.js`, `requirements.txt`.

### Βάση δεδομένων

- **users** (`id`, `name`, `email` UNIQUE, `password_hash`, `created`). Εδώ υπάρχει μόνο ο admin. Ο κωδικός αποθηκεύεται μόνο ως hash. Ο admin **δεν** φτιάχνεται από τη σελίδα, αλλά μία φορά από το τερματικό με το `create_admin.py`.
- **programs** (`id`, `title`, `description`, `pool`, `days`, `time_start`, `time_end`, `created_by` INTEGER REFERENCES users(id), `created`).

### Συμβόλαιο API

Κανείς δεν το αλλάζει μόνος του. Αν χρειαστεί αλλαγή, τη συμφωνούμε και τη γράφουμε εδώ.

| Μέθοδος | Διαδρομή | Σώμα (JSON) | Επιτυχία | Σφάλματα |
|---|---|---|---|---|
| GET | `/api/programs` | – | 200 `[{id, title, description, pool, days, time_start, time_end}]` | – |
| GET | `/api/programs/<id>` | – | 200 `{id, title, description, pool, days, time_start, time_end}` | 404 |
| POST | `/api/login` | email, password | 200 `{id, name, email}`, και ο χρήστης συνδέεται | 401 «Λάθος email ή κωδικός.» |
| POST | `/api/logout` | – | 200 | – |
| GET | `/api/me` | – | 200 `{id, name, email}` | 401 (κανείς συνδεδεμένος) |
| POST | `/api/programs` | title, description, pool, days, time_start, time_end | 201 `{id}` | 400 (κενός τίτλος, λάθος ώρα, έναρξη μετά τη λήξη), 401 |
| PUT | `/api/programs/<id>` | title, description, pool, days, time_start, time_end | 200 `{message}` | 400, 401, 404 |
| DELETE | `/api/programs/<id>` | – | 200 `{message}` | 401, 404 |

**Κοινοί κανόνες**

- Όλα τα σφάλματα επιστρέφονται ως `{"error": "μήνυμα στα ελληνικά"}`.
- Οι GET των προγραμμάτων είναι δημόσιες. POST, PUT και DELETE θέλουν σύνδεση (αλλιώς 401).
- `pool`: `"mikri"` ή `"megali"`. `days`: κείμενο, π.χ. `"Δευτέρα–Παρασκευή"`. Ώρες σε μορφή `HH:MM`.
- Το `created_by` το βάζει ο server από το session, όχι από το JSON.
- Τα δικαιολογητικά εγγραφής μένουν σταθερό κείμενο στο `register.html` και δεν έρχονται από το API.
- Τα `login.html`, `admin.html` και `account.js` μπαίνουν στη λίστα `PUBLIC_FILES` του `server.py`.
- Το `SECRET_KEY` ορίζεται με `export` στο τερματικό και δεν γράφεται ποτέ σε αρχείο του repository.

### Μοιρασιά δουλειάς

Ένα issue για κάθε κομμάτι, με υπεύθυνο, και ο καθένας στο δικό του branch.

| # | Issue | Υπεύθυνος | Branch | Αρχεία |
|---|---|---|---|---|
| 1 | Βάση: πίνακες `users` και `programs`, script `create_admin.py` | Μέλος Α | `vasi-programmata` | `server.py`, `create_admin.py` |
| 2 | Σύνδεση admin: login, logout, me, session | Μέλος Α | `admin-api` | `server.py` |
| 3 | API προγραμμάτων: GET δημόσια, POST/PUT/DELETE μόνο με σύνδεση | Μέλος Α | `admin-api` | `server.py` |
| 4 | Το `schedule.html` φορτώνει τα προγράμματα από το `GET /api/programs` | Μέλος Β | `programmata-api` | `schedule.html`, `app.js` |
| 5 | Σελίδες `login.html` και `admin.html`, `account.js` | Μέλος Β | `admin-selides` | `login.html`, `admin.html`, `account.js`, `app.js` |

Σειρά ένωσης: πρώτα το pull request του backend (review από το μέλος Β), μετά το frontend πάνω στο νέο `main` (review από το μέλος Α).

Εκτέλεση μετά την υλοποίηση:

```bash
export SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
pip install -r requirements.txt
python3 create_admin.py      # μία φορά, ζητά όνομα, email και κωδικό
python3 server.py
```
