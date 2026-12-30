# Άρτεμις '78

Η ιστοσελίδα της ομάδας κολύμβησης, με blog που το ενημερώνει η γραμματεία.
Python, Flask, SQLite και απλή JavaScript.

## Εκκίνηση στο GitHub Codespaces

Στο GitHub: **Code > Codespaces > Create codespace**. Στο τερματικό, μπες στον φάκελο
με `cd server` και τρέξε δύο εντολές:

```bash
pip install -r requirements.txt
python3 server.py
```

Άνοιξε τη θύρα **8000** από την καρτέλα **Ports**. Η βάση φτιάχνεται μόνη της, άδεια.

## Δοκιμαστικά δεδομένα

Με μία εντολή, μέσα από τον φάκελο `server` (αν τρέχει ο server, σε δεύτερο τερματικό):

```bash
python3 server.py demo
```

Βάζει 8 ψεύτικα άρθρα και έναν λογαριασμό για το `/login.html`:

- Username: `demo`
- Κωδικός: `artemis-demo-2026`

**Μόνο για δοκιμή.** Ο κωδικός είναι δημόσιος, οπότε μην τρέξεις την εντολή σε κανονικό site.
Η εντολή δεν σβήνει ποτέ υπάρχοντα δεδομένα.

## Κανονικός λογαριασμός

```bash
python3 server.py create-user
```

## Εκκίνηση στον υπολογιστή σου (Linux)

```bash
sudo apt install python3-venv      # μόνο αν λείπει
cd server
python3 -m venv .venv
source .venv/bin/activate          # σε κάθε νέο τερματικό
pip install -r requirements.txt
python3 server.py create-user
python3 server.py
```

Μετά άνοιξε το http://127.0.0.1:8000. Σταματάς τον server με `Ctrl+C`.

## Σελίδες

| Σελίδα | Ποιος | Τι κάνει |
|---|---|---|
| `/blog.html` | Όλοι | Λίστα άρθρων |
| `/article.html?id=1` | Όλοι | Ένα άρθρο |
| `/login.html` | Γραμματεία, διοίκηση | Σύνδεση |
| `/admin.html` | Μετά από σύνδεση | Δημιουργία, επεξεργασία, διαγραφή |

Το `/login.html` δεν υπάρχει στο μενού, το ανοίγεις από τη διεύθυνση.

## API

| Μέθοδος και διαδρομή | Τι κάνει | Login | Κωδικοί HTTP |
|---|---|---|---|
| `GET /api/articles?page=1` | 6 άρθρα ανά σελίδα, τα νεότερα πρώτα | Όχι | 200, 400 |
| `GET /api/articles/5` | Ολόκληρο το άρθρο | Όχι | 200, 400, 404 |
| `POST /api/articles` | Νέο άρθρο | Ναι | 201, 400, 401, 413 |
| `PUT /api/articles/5` | Αλλαγή άρθρου | Ναι | 200, 400, 401, 404, 413 |
| `DELETE /api/articles/5` | Διαγραφή άρθρου και εικόνας | Ναι | 204, 400, 401, 404 |

- Τα `POST` και `PUT` δέχονται `multipart/form-data`: `title`, `body` και προαιρετικά `image`.
  Στο `PUT`, το `remove_image=1` αφαιρεί την εικόνα.
- Τα `POST`, `PUT` και `DELETE` χρειάζονται το CSRF token στην κεφαλίδα `X-CSRFToken`.
- Τα λάθη είναι JSON: `{"error": "μήνυμα στα ελληνικά"}`.

## GitHub Pages

Δείχνει μόνο το δημόσιο μέρος, με δοκιμαστικά άρθρα («Λειτουργία επίδειξης»).
Login και διαχείριση χρειάζονται τον server.

1. **Settings > Pages > Source: GitHub Actions**
2. **Actions > Pages > Run workflow**

## Δεδομένα

Η βάση και οι εικόνες είναι στο `server/instance/` και **δεν ανεβαίνουν στο git**.
Αν διαγράψεις το codespace, χάνονται. Για αντίγραφο ασφαλείας σταμάτα τον server και
αντίγραψε όλο τον φάκελο `server/instance/`.

Το `server/.env` περιέχει το μυστικό κλειδί και φτιάχνεται μόνο του. Μην το μοιράζεσαι.

## Πριν χρησιμοποιηθεί από πραγματικό κοινό

Το `python3 server.py` ξεκινά τον δοκιμαστικό server του Flask. Αρκεί για την εργασία.
Για κανονική λειτουργία χρειάζεται server παραγωγής (π.χ. gunicorn) και HTTPS.
