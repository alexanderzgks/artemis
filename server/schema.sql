-- Οι πίνακες της βάσης. Τρέχει αυτόματα σε κάθε εκκίνηση του server.py.
-- Το IF NOT EXISTS σημαίνει ότι δεν πειράζει πίνακες που υπάρχουν ήδη.
-- Οι ημερομηνίες αποθηκεύονται σε ώρα UTC.

CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS articles (
    id         INTEGER PRIMARY KEY,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    image      TEXT,                -- όνομα αρχείου, κενό αν δεν έχει εικόνα
    author_id  INTEGER NOT NULL REFERENCES users (id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT                 -- κενό μέχρι την πρώτη επεξεργασία
);

-- Αποτυχημένες συνδέσεις ανά username, για το όριο των 5 προσπαθειών.
CREATE TABLE IF NOT EXISTS login_attempts (
    username    TEXT PRIMARY KEY,
    failures    INTEGER NOT NULL,
    last_failed INTEGER NOT NULL     -- δευτερόλεπτα (Unix time)
);
