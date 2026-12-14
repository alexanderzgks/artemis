# Prompts για την εργασία (προσαρμογή του §4)

Επικολλήστε στο τέλος κάθε prompt τον πίνακα «Συμβόλαιο API» από το README.

## Μέλος Α: backend (επισυνάψτε το server.py)

```
Έχω εφαρμογή Flask με SQLite (server.py) για την ιστοσελίδα ενός κολυμβητικού
συλλόγου. Θέλω πίνακα προγραμμάτων και λογαριασμό διαχειριστή, σύμφωνα με το
συμβόλαιο API που επικολλώ στο τέλος.

1. Νέος πίνακας users (id, name, email UNIQUE, password_hash, created). Ο κωδικός
αποθηκεύεται μόνο με werkzeug.security.generate_password_hash και ελέγχεται με
check_password_hash. Το email αποθηκεύεται με μικρά γράμματα.
2. Νέος πίνακας programs (id, title, description, pool, days, time_start, time_end,
created_by INTEGER REFERENCES users(id), created). Αν η βάση υπάρχει ήδη, έλεγξε με
PRAGMA table_info τι λείπει και πρόσθεσέ το με ALTER TABLE, χωρίς να χαθούν δεδομένα.
Βάλε και PRAGMA foreign_keys = ON στη connect().
3. Δεν υπάρχει εγγραφή από τη σελίδα. Φτιάξε ξεχωριστό script create_admin.py που
ζητά από το τερματικό όνομα, email και κωδικό (με getpass) και προσθέτει τον χρήστη.
4. app.secret_key από τη μεταβλητή περιβάλλοντος SECRET_KEY. Μετά από σύνδεση,
session["user_id"] = το id του χρήστη. Μία βοηθητική συνάρτηση current_user() που
επιστρέφει τον χρήστη του session ή None.
5. Οι διαδρομές του συμβολαίου. Στη σύνδεση, το ίδιο μήνυμα για λάθος email και για
λάθος κωδικό. GET /api/programs και GET /api/programs/<id> δημόσια. POST, PUT και
DELETE: 401 χωρίς σύνδεση. Το created_by παίρνεται από το session, όχι από το JSON.
Έλεγχος ότι το pool είναι "mikri" ή "megali", ότι οι ώρες είναι HH:MM και ότι η
έναρξη είναι πριν από τη λήξη.
6. Πρόσθεσε login.html, admin.html και account.js στο PUBLIC_FILES.

Μόνο παραμετρικά ερωτήματα με ?. Δώσε μου μόνο τα κομμάτια που αλλάζουν ή
προστίθενται και πες μου ακριβώς πού μπαίνει το καθένα.
```

Δοκιμή με curl:

```bash
curl -i localhost:8000/api/programs
curl -i -c cookie.txt -X POST localhost:8000/api/login -H "Content-Type: application/json" -d '{"email":"admin@artemis78.gr","password":"o-kodikos-sas"}'
curl -i -b cookie.txt -X POST localhost:8000/api/programs -H "Content-Type: application/json" -d '{"title":"Προαγωνιστική","description":"","pool":"megali","days":"Δευτέρα–Παρασκευή","time_start":"17:30","time_end":"19:00"}'
# πρέπει να αποτύχει με 401:
curl -i -X POST localhost:8000/api/programs -H "Content-Type: application/json" -d '{"title":"Χωρίς σύνδεση","pool":"mikri","days":"Σάββατο","time_start":"11:00","time_end":"11:30"}'
```

## Μέλος Β: σελίδες (επισυνάψτε index.html και app.js)

```
Έχω ιστοσελίδα κολυμβητικού συλλόγου (index.html, app.js) με backend Flask.
Το backend δίνει προγράμματα και λογαριασμό διαχειριστή σύμφωνα με το συμβόλαιο
API που επικολλώ στο τέλος. Ο server τηρεί τη σύνδεση με cookie, οπότε τα fetch
προς την ίδια διεύθυνση δεν χρειάζονται τίποτα επιπλέον.

1. index.html: τρεις ενότητες. «Η ομάδα» (σύντομο κείμενο για τον σύλλογο και το
κολυμβητήριο Νίκαιας). «Εγγραφή»: λίστα με τα δικαιολογητικά και ότι η εγγραφή
γίνεται στη γραμματεία, χωρίς φόρμα. «Προγράμματα»: πίνακας που γεμίζει από το
GET /api/programs (τίτλος, πισίνα, μέρες, ώρες).
2. Νέο account.js, που φορτώνεται σε όλες τις σελίδες πριν από το app.js. Καλεί μία
φορά το GET /api/me και κρατά το αποτέλεσμα σε μια μεταβλητή currentUser (Promise
με τον χρήστη ή null). Στο μενού, το <li id="account"> δείχνει τίποτα αν δεν υπάρχει
χρήστης, αλλιώς σύνδεσμο «Διαχείριση» και κουμπί «Αποσύνδεση» (POST /api/logout και
μετά στο index.html).
3. Νέα login.html, με την ίδια κεφαλίδα, μενού και υποσέλιδο με το index.html, label
σε κάθε πεδίο και περιοχή για το μήνυμα λάθους του server. Μετά από επιτυχία πηγαίνει
στο admin.html.
4. Νέα admin.html: αν δεν υπάρχει χρήστης, πηγαίνει στο login.html. Αλλιώς φόρμα
«Νέο πρόγραμμα» (POST) και λίστα προγραμμάτων με κουμπιά «Αλλαγή» (γεμίζει τη
φόρμα, PUT) και «Διαγραφή» (DELETE, με επιβεβαίωση). Αν ο server απαντήσει 401,
πηγαίνει στη σύνδεση.

Ό,τι έρχεται από τον server μπαίνει στη σελίδα με textContent, όχι με innerHTML.
Δώσε μου τα νέα αρχεία ολόκληρα, και για τα υπάρχοντα μόνο ό,τι αλλάζει και πού.
```
