"""Backend για το site της ομάδας κολύμβησης Άρτεμις.

Μέσα από τον φάκελο server/:
    python3 server.py                ξεκινά τον server
    python3 server.py create-user    φτιάχνει λογαριασμό
    python3 server.py demo           βάζει δοκιμαστικά δεδομένα
"""

import json
import os
import re
import secrets
import shutil
import smtplib
import sqlite3
import ssl
import sys
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from functools import wraps
from getpass import getpass
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv
from flask import (Flask, abort, g, jsonify, redirect, render_template, request,
                   send_from_directory, session, url_for)
from flask.sessions import SecureCookieSessionInterface
from flask_wtf.csrf import CSRFError, CSRFProtect
from PIL import Image, ImageOps
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR.parent / "public"
INSTANCE_DIR = BASE_DIR / "instance"
DATABASE = INSTANCE_DIR / "artemis.db"
UPLOAD_DIR = INSTANCE_DIR / "uploads"

# ---------- Όρια ----------

ARTICLES_PER_PAGE = 6
EXCERPT_LENGTH = 200
TITLE_MAX = 150
BODY_MAX = 20000
USERNAME_MAX = 50
PASSWORD_MIN = 10
MAX_FAILURES = 5
LOCK_SECONDS = 15 * 60
IMAGE_MAX_BYTES = 5 * 1024 * 1024
IMAGE_MAX_PIXELS = 50_000_000  # μικρό αρχείο μπορεί να κρύβει τεράστια εικόνα
IMAGE_TYPES = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}

# Φόρμα επικοινωνίας. Τα ίδια όρια και τμήματα έχει και το contact-form.js.
CONTACT_NAME_MAX = 60
CONTACT_EMAIL_MAX = 100
CONTACT_MESSAGE_MAX = 1000
CONTACTS_PER_HOUR = 30
CONTACT_GROUPS = [
    "Δεν είμαι σίγουρος/η",
    "Μικρή Πισίνα (5–7)",
    "Ακαδημίες Μεγάλης Πισίνας (8–11)",
    "Προαγωνιστική (12–13)",
    "Αγωνιστική (14+)",
]
EMAIL_PATTERN = re.compile(
    r"[A-Za-z0-9_%+-]+(\.[A-Za-z0-9_%+-]+)*@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}")
contact_times = []  # πότε στάλθηκαν τα τελευταία μηνύματα, για το όριο ανά ώρα

# Λογαριασμός της εντολής demo. Ο κωδικός είναι δημόσιος, μόνο για δοκιμές.
DEMO_USERNAME = "demo"
DEMO_PASSWORD = "artemis-demo-2026"

# ---------- Ρυθμίσεις ----------

ENV_FILE = BASE_DIR / ".env"

# Την πρώτη φορά φτιάχνει μόνο του το .env με ένα τυχαίο κλειδί.
if not ENV_FILE.exists():
    ENV_FILE.write_text(f"SECRET_KEY={secrets.token_hex(32)}\n")
    ENV_FILE.chmod(0o600)  # το διαβάζει μόνο ο ιδιοκτήτης του

load_dotenv(ENV_FILE)

# Με static_url_path="" το public/css/style.css ανοίγει ως /css/style.css,
# οπότε τα links που έχουν ήδη οι σελίδες δουλεύουν χωρίς αλλαγές.
app = Flask(__name__, static_folder=PUBLIC_DIR, static_url_path="")

# Το κλειδί υπογράφει τα cookies. Χωρίς αυτό ο server δεν ξεκινά.
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
if not app.config["SECRET_KEY"]:
    raise RuntimeError("Λείπει το SECRET_KEY από το αρχείο server/.env")

# Από ποιο email φεύγουν τα μηνύματα της φόρμας και σε ποιο πηγαίνουν.
# Αν λείπουν, το μήνυμα απλώς τυπώνεται στο τερματικό.
MAIL_HOST = os.environ.get("MAIL_HOST") or "smtp.gmail.com"
MAIL_USER = os.environ.get("MAIL_USER")
MAIL_PASSWORD = os.environ.get("MAIL_PASSWORD")
MAIL_TO = os.environ.get("MAIL_TO")

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,    # η JavaScript δεν διαβάζει το cookie
    SESSION_COOKIE_SAMESITE="Lax",   # δεν στέλνεται σε φόρμες άλλων site
    PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
    WTF_CSRF_TIME_LIMIT=None,        # το token ισχύει όσο και η σύνδεση
    # Το Codespaces αλλάζει το όνομα του host, οπότε ο έλεγχος Referer θα
    # έκοβε και τις σωστές φόρμες. Το ίδιο το token ελέγχεται πάντα.
    WTF_CSRF_SSL_STRICT=False,
    # Πιο μεγάλο από τα 5 MB της εικόνας, ώστε μια κάπως μεγαλύτερη εικόνα
    # να παίρνει κανονικό μήνυμα χωρίς να χάνεται το κείμενο.
    MAX_CONTENT_LENGTH=20 * 1024 * 1024,
)

# Το Codespaces δέχεται HTTPS και μιλά στον server με HTTP. Έτσι μαθαίνουμε
# ότι ο επισκέπτης ήρθε με HTTPS.
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=0, x_proto=1, x_host=0)


class SessionInterface(SecureCookieSessionInterface):
    """Βάζει Secure στο cookie μόνο όταν η σύνδεση είναι HTTPS."""

    def get_cookie_secure(self, app):
        return request.is_secure


app.session_interface = SessionInterface()

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# ---------- Βάση ----------

def get_db():
    """Ανοίγει μία σύνδεση ανά αίτημα και την ξαναχρησιμοποιεί."""
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row  # row["title"] αντί για row[1]
        g.db.execute("PRAGMA foreign_keys = ON")  # στη SQLite είναι κλειστό
    return g.db


@app.teardown_appcontext
def close_db(error):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    """Φτιάχνει όσους πίνακες λείπουν, χωρίς να σβήνει υπάρχοντα δεδομένα."""
    get_db().executescript((BASE_DIR / "schema.sql").read_text(encoding="utf-8"))


# Τρέχει σε κάθε εκκίνηση, ώστε η βάση να είναι πάντα έτοιμη.
with app.app_context():
    init_db()


def parse_number(text):
    """Θετικός ακέραιος από τη διεύθυνση, ή None αν δεν είναι έγκυρος."""
    if re.fullmatch(r"[0-9]{1,9}", text or "") and int(text) > 0:
        return int(text)
    return None


def find_article(article_id):
    return get_db().execute(
        "SELECT * FROM articles WHERE id = ?", (article_id,)).fetchone()


# ---------- Χρήστες και login ----------

def create_user():
    """Ρωτά στοιχεία στο τερματικό και αποθηκεύει νέο λογαριασμό."""
    username = input("Username: ").strip().lower()
    if not 3 <= len(username) <= USERNAME_MAX:
        sys.exit(f"Το username πρέπει να έχει 3 έως {USERNAME_MAX} χαρακτήρες.")
    password = getpass("Κωδικός (δεν φαίνεται όσο γράφεις): ")
    if len(password) < PASSWORD_MIN:
        sys.exit(f"Ο κωδικός πρέπει να έχει τουλάχιστον {PASSWORD_MIN} χαρακτήρες.")
    if getpass("Ξανά ο κωδικός: ") != password:
        sys.exit("Οι δύο κωδικοί δεν είναι ίδιοι.")

    with app.app_context():
        db = get_db()
        try:
            db.execute("INSERT INTO users (username, password_hash) VALUES (?, ?)",
                       (username, generate_password_hash(password)))
        except sqlite3.IntegrityError:
            sys.exit("Υπάρχει ήδη λογαριασμός με αυτό το username.")
        db.commit()
    print(f"Ο λογαριασμός «{username}» δημιουργήθηκε.")


@app.before_request
def load_user():
    """Βρίσκει ποιος είναι συνδεδεμένος, αν είναι κάποιος."""
    g.user = None
    if "user_id" in session:
        g.user = get_db().execute("SELECT id, username FROM users WHERE id = ?",
                                  (session["user_id"],)).fetchone()


# Ελέγχει το token σε κάθε POST, PUT και DELETE. Μπαίνει μετά το load_user,
# ώστε σε λάθος token να ξέρουμε αν ο χρήστης είναι συνδεδεμένος.
csrf = CSRFProtect(app)


def login_required(view):
    """Μπαίνει πάνω από κάθε σελίδα που θέλει σύνδεση."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        if g.user is None:
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapped


def api_login_required(view):
    """Το ίδιο για το API: αντί για μεταφορά στο login, επιστρέφει 401."""
    @wraps(view)
    def wrapped(*args, **kwargs):
        if g.user is None:
            return api_error("Πρέπει να συνδεθείς.", 401)
        return view(*args, **kwargs)
    return wrapped


# Όταν το username δεν υπάρχει, ελέγχουμε αυτό το hash, ώστε η απάντηση να
# παίρνει τον ίδιο χρόνο και να μη φανερώνει ποια usernames υπάρχουν.
DUMMY_HASH = generate_password_hash(secrets.token_hex(16))


def is_locked(username):
    db = get_db()
    db.execute("DELETE FROM login_attempts WHERE last_failed < ?",
               (int(time.time()) - LOCK_SECONDS,))
    db.commit()
    row = db.execute("SELECT failures FROM login_attempts WHERE username = ?",
                     (username,)).fetchone()
    return row is not None and row["failures"] >= MAX_FAILURES


def record_failure(username):
    db = get_db()
    db.execute("""INSERT INTO login_attempts (username, failures, last_failed)
                  VALUES (?, 1, ?)
                  ON CONFLICT (username) DO UPDATE
                  SET failures = failures + 1, last_failed = excluded.last_failed""",
               (username, int(time.time())))
    db.commit()


@app.route("/login.html", methods=["GET", "POST"])
def login():
    if g.user:
        return redirect(url_for("admin"))
    if request.method == "GET":
        return render_template("login.html")

    username = request.form.get("username", "").strip().lower()[:USERNAME_MAX]
    password = request.form.get("password", "")

    if is_locked(username):
        error = "Πολλές αποτυχημένες προσπάθειες. Δοκίμασε ξανά σε 15 λεπτά."
        return render_template("login.html", error=error, username=username), 429

    user = get_db().execute("SELECT * FROM users WHERE username = ?",
                            (username,)).fetchone()
    password_ok = check_password_hash(
        user["password_hash"] if user else DUMMY_HASH, password)
    if not user or not password_ok:
        record_failure(username)
        error = "Λάθος username ή κωδικός."
        return render_template("login.html", error=error, username=username), 400

    db = get_db()
    db.execute("DELETE FROM login_attempts WHERE username = ?", (username,))
    db.commit()
    session.clear()
    session["user_id"] = user["id"]
    session.permanent = True  # λήγει μετά από 8 ώρες χωρίς χρήση
    return redirect(url_for("admin"))


@app.post("/logout")
@login_required
def logout():
    session.clear()
    return redirect(url_for("login"))


# ---------- Εικόνες ----------

def image_too_big(upload):
    upload.stream.seek(0, os.SEEK_END)  # πάμε στο τέλος για να δούμε το μέγεθος
    size = upload.stream.tell()
    upload.stream.seek(0)
    return size > IMAGE_MAX_BYTES


def save_image(upload):
    """Ελέγχει και αποθηκεύει την εικόνα. Επιστρέφει (όνομα, μήνυμα λάθους)."""
    bad_image = "Η εικόνα πρέπει να είναι κανονικό αρχείο JPG, PNG ή WebP."
    try:
        # Το Pillow κοιτάζει το περιεχόμενο, όχι την κατάληξη του ονόματος.
        image = Image.open(upload.stream, formats=list(IMAGE_TYPES))
        if image.width * image.height > IMAGE_MAX_PIXELS:
            return None, "Η εικόνα έχει πολύ μεγάλες διαστάσεις."
        # Κάποια κινητά βγάζουν JPEG που το Pillow ονομάζει MPO.
        kind = "JPEG" if image.format == "MPO" else image.format
        profile = image.info.get("icc_profile")
        image = ImageOps.exif_transpose(image)  # ίσια η φωτογραφία του κινητού
        if kind == "JPEG" and image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
            profile = None

        # Αντιγράφουμε μόνο τα pixels: έτσι χάνονται κρυφά δεδομένα, όπως
        # η τοποθεσία GPS, και ό,τι ξένο έχει μπει μέσα στο αρχείο.
        clean = Image.new(image.mode, image.size)
        if image.mode == "P":
            image = image.convert("RGBA")
            clean = Image.new("RGBA", image.size)
        clean.paste(image)
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError):
        return None, bad_image

    # Τυχαίο όνομα: δεν εμπιστευόμαστε ποτέ το όνομα που έστειλε ο χρήστης.
    name = secrets.token_hex(16) + IMAGE_TYPES[kind]
    options = {"icc_profile": profile} if profile else {}
    if kind != "PNG":
        options["quality"] = 88
    clean.save(UPLOAD_DIR / name, format=kind, **options)
    return name, None


def delete_image(name):
    if name:
        (UPLOAD_DIR / name).unlink(missing_ok=True)


@app.get("/uploads/<filename>")
def uploads(filename):
    return send_from_directory(UPLOAD_DIR, filename)


# ---------- Σελίδα διαχείρισης ----------
# Μόνο δείχνει τη φόρμα και τη λίστα. Οι αλλαγές γίνονται από το API, που το
# καλεί το public/js/page/admin.js.

@app.get("/admin.html")
@login_required
def admin():
    """Χωρίς ?edit η φόρμα είναι κενή, με ?edit=5 έχει το άρθρο 5."""
    article = None
    if "edit" in request.args:
        article_id = parse_number(request.args["edit"])
        article = find_article(article_id) if article_id else None
        if article is None:
            abort(404)
    articles = get_db().execute(
        "SELECT id, title, created_at FROM articles ORDER BY created_at DESC, id DESC").fetchall()
    return render_template("admin.html", article=article, articles=articles,
                           title_max=TITLE_MAX, body_max=BODY_MAX)


@app.template_filter("greek_date")
def greek_date(text):
    """Από ώρα UTC της βάσης σε ημερομηνία Ελλάδας, π.χ. 29/12/2026."""
    moment = datetime.fromisoformat(text).replace(tzinfo=timezone.utc)
    return moment.astimezone(ZoneInfo("Europe/Athens")).strftime("%d/%m/%Y")


# ---------- API: κοινές συναρτήσεις ----------

def api_error(message, code):
    return jsonify(error=message), code


def article_json(article):
    """Τα κοινά πεδία. Ο συντάκτης δεν στέλνεται ποτέ."""
    return {
        "id": article["id"],
        "title": article["title"],
        "image": f"uploads/{article['image']}" if article["image"] else None,
        "date": article["created_at"].replace(" ", "T") + "Z",  # Z σημαίνει UTC
    }


def full_article_json(article):
    return article_json(article) | {"body": article["body"]}


def make_excerpt(body):
    text = " ".join(body.split())
    if len(text) <= EXCERPT_LENGTH:
        return text
    return text[:EXCERPT_LENGTH].rsplit(" ", 1)[0].rstrip(".,;:· ") + "…"


def read_text_fields():
    """Διαβάζει τίτλο και κείμενο. Επιστρέφει (τίτλος, κείμενο, μήνυμα λάθους)."""
    title = " ".join(request.form.get("title", "").split())
    body = request.form.get("body", "").replace("\r\n", "\n").strip()
    errors = []
    if not title:
        errors.append("Συμπλήρωσε τον τίτλο.")
    elif len(title) > TITLE_MAX:
        errors.append(f"Ο τίτλος μπορεί να έχει έως {TITLE_MAX} χαρακτήρες.")
    if not body:
        errors.append("Γράψε το κείμενο του άρθρου.")
    elif len(body) > BODY_MAX:
        errors.append(f"Το κείμενο μπορεί να έχει έως {BODY_MAX} χαρακτήρες.")
    return title, body, " ".join(errors)


def read_image():
    """Αποθηκεύει την εικόνα, αν στάλθηκε. Επιστρέφει (όνομα, απάντηση λάθους)."""
    upload = request.files.get("image")
    if not upload or not upload.filename:
        return None, None  # η εικόνα είναι προαιρετική
    if image_too_big(upload):
        return None, api_error("Η εικόνα είναι μεγαλύτερη από 5 MB.", 413)
    name, message = save_image(upload)
    if message:
        return None, api_error(message, 400)
    return name, None


def get_article(article_id):
    """Βρίσκει το άρθρο της διεύθυνσης. Επιστρέφει (άρθρο, απάντηση λάθους)."""
    number = parse_number(article_id)
    if number is None:
        return None, api_error("Ο αριθμός άρθρου δεν είναι έγκυρος.", 400)
    article = find_article(number)
    if article is None:
        return None, api_error("Το άρθρο δεν βρέθηκε.", 404)
    return article, None


# ---------- API: ανάγνωση, για όλους ----------

@app.get("/api/articles")
def api_articles():
    page = parse_number(request.args.get("page", "1"))
    if page is None:
        return api_error("Ο αριθμός σελίδας δεν είναι έγκυρος.", 400)
    # Ζητάμε ένα παραπάνω, για να ξέρουμε αν υπάρχουν παλαιότερα.
    rows = get_db().execute(
        "SELECT * FROM articles ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
        (ARTICLES_PER_PAGE + 1, (page - 1) * ARTICLES_PER_PAGE)).fetchall()
    articles = [article_json(row) | {"excerpt": make_excerpt(row["body"])}
                for row in rows[:ARTICLES_PER_PAGE]]
    return jsonify(articles=articles, page=page, has_older=len(rows) > ARTICLES_PER_PAGE)


@app.get("/api/articles/<article_id>")
def api_article(article_id):
    article, error = get_article(article_id)
    if error:
        return error
    return jsonify(full_article_json(article))


# ---------- API: αλλαγές, μόνο με σύνδεση ----------

@app.post("/api/articles")
@api_login_required
def api_create_article():
    title, body, message = read_text_fields()
    if message:
        return api_error(message, 400)
    image, error = read_image()
    if error:
        return error

    db = get_db()
    cursor = db.execute(
        "INSERT INTO articles (title, body, image, author_id) VALUES (?, ?, ?, ?)",
        (title, body, image, g.user["id"]))
    db.commit()
    return jsonify(full_article_json(find_article(cursor.lastrowid))), 201


@app.put("/api/articles/<article_id>")
@api_login_required
def api_update_article(article_id):
    article, error = get_article(article_id)
    if error:
        return error
    title, body, message = read_text_fields()
    if message:
        return api_error(message, 400)
    new_image, error = read_image()
    if error:
        return error

    # Νέα εικόνα, ή καμία αν ζητήθηκε αφαίρεση, αλλιώς μένει η παλιά.
    old_image = article["image"]
    if new_image:
        image = new_image
    elif request.form.get("remove_image"):
        image = None
    else:
        image = old_image

    db = get_db()
    db.execute("""UPDATE articles SET title = ?, body = ?, image = ?,
                  updated_at = CURRENT_TIMESTAMP WHERE id = ?""",
               (title, body, image, article["id"]))
    db.commit()
    if image != old_image:
        delete_image(old_image)
    return jsonify(full_article_json(find_article(article["id"])))


@app.delete("/api/articles/<article_id>")
@api_login_required
def api_delete_article(article_id):
    article, error = get_article(article_id)
    if error:
        return error
    db = get_db()
    db.execute("DELETE FROM articles WHERE id = ?", (article["id"],))
    db.commit()
    delete_image(article["image"])
    return "", 204  # πέτυχε, δεν υπάρχει κάτι να στείλουμε


# ---------- API: φόρμα επικοινωνίας, για όλους ----------

def read_contact_fields():
    """Διαβάζει και ελέγχει τη φόρμα. Επιστρέφει (στοιχεία, μήνυμα λάθους)."""
    fields = {
        "name": " ".join(request.form.get("name", "").split()),
        "email": request.form.get("email", "").strip(),
        "phone": re.sub(r"[\s.-]", "", request.form.get("phone", "")),
        "group": request.form.get("group", ""),
        "message": request.form.get("message", "").replace("\r\n", "\n").strip(),
    }
    fields["phone"] = re.sub(r"^(\+30|0030)", "", fields["phone"])

    errors = []
    name = fields["name"]
    if (not 5 <= len(name) <= CONTACT_NAME_MAX or " " not in name
            or not all(c.isalpha() or c in " '.-" for c in name)):
        errors.append("Γράψε όνομα και επώνυμο, μόνο με γράμματα.")
    if len(fields["email"]) > CONTACT_EMAIL_MAX or not EMAIL_PATTERN.fullmatch(fields["email"]):
        errors.append("Το email δεν είναι έγκυρο.")
    # Το τηλέφωνο είναι προαιρετικό
    if fields["phone"] and not re.fullmatch(r"2[0-9]{9}|69[0-9]{8}", fields["phone"]):
        errors.append("Το τηλέφωνο δεν είναι έγκυρο.")
    if fields["group"] not in CONTACT_GROUPS:
        errors.append("Διάλεξε τμήμα από τη λίστα.")
    if not 5 <= len(fields["message"]) <= CONTACT_MESSAGE_MAX:
        errors.append(f"Το μήνυμα πρέπει να έχει 5 έως {CONTACT_MESSAGE_MAX} χαρακτήρες.")
    elif len(re.findall(r"https?://|www\.", fields["message"], re.IGNORECASE)) > 1:
        errors.append("Το μήνυμα έχει πολλά links.")
    return fields, " ".join(errors)


def too_many_contacts():
    """Όριο για όλο το site, ώστε κανείς να μη γεμίσει το email της ομάδας."""
    now = time.time()
    contact_times[:] = [t for t in contact_times if now - t < 3600]
    if len(contact_times) >= CONTACTS_PER_HOUR:
        return True
    contact_times.append(now)
    return False


def make_email(fields):
    email = EmailMessage()
    email["Subject"] = "Νέο μήνυμα από το site του Άρτεμις '78"
    email["From"] = MAIL_USER
    email["To"] = MAIL_TO
    email["Reply-To"] = fields["email"]  # η «Απάντηση» πηγαίνει στον επισκέπτη
    email.set_content(contact_text(fields))
    return email


def contact_text(fields):
    return (f"Ονοματεπώνυμο: {fields['name']}\n"
            f"Email: {fields['email']}\n"
            f"Τηλέφωνο: {fields['phone'] or '-'}\n"
            f"Τμήμα: {fields['group']}\n\n"
            f"{fields['message']}\n")


# Χωρίς CSRF token: η φόρμα είναι δημόσια και δεν χρησιμοποιεί τη σύνδεση.
@app.post("/api/contact")
@csrf.exempt
def api_contact():
    success = "Το μήνυμα στάλθηκε! Θα σου απαντήσουμε το συντομότερο."
    if request.form.get("_gotcha"):  # κρυφό πεδίο, το συμπληρώνουν μόνο bots
        return jsonify(message=success)

    fields, error = read_contact_fields()
    if error:
        return api_error(error, 400)
    if too_many_contacts():
        return api_error("Στάλθηκαν πολλά μηνύματα. Δοκίμασε ξανά αργότερα.", 429)

    if not (MAIL_USER and MAIL_PASSWORD and MAIL_TO):
        print("--- Μήνυμα φόρμας (δεν στάλθηκε email) ---", contact_text(fields),
              sep="\n", flush=True)
        return jsonify(message="Δοκιμαστική λειτουργία: το μήνυμα ελέγχθηκε, "
                               "αλλά δεν στάλθηκε email.")

    try:
        with smtplib.SMTP(MAIL_HOST, 587, timeout=15) as server:
            server.starttls(context=ssl.create_default_context())  # κρυπτογράφηση
            server.login(MAIL_USER, MAIL_PASSWORD)
            server.send_message(make_email(fields))
    except (OSError, smtplib.SMTPException) as error:
        # Η αιτία φαίνεται μόνο στο τερματικό, όχι στον επισκέπτη.
        print("Αποτυχία αποστολής email:", error, flush=True)
        return api_error("Το μήνυμα δεν στάλθηκε. Δοκίμασε ξανά σε λίγο.", 502)
    return jsonify(message=success)


# ---------- Σελίδες ----------
# Οι υπόλοιπες (about.html, blog.html κτλ.) σερβίρονται αυτόματα από το public/.

@app.get("/")
def home():
    return app.send_static_file("index.html")


# ---------- Λάθη και κοινές ρυθμίσεις απαντήσεων ----------

@app.errorhandler(CSRFError)
def csrf_error(error):
    if request.path.startswith("/api/"):
        if g.user is None:
            return api_error("Πρέπει να συνδεθείς.", 401)
        return api_error("Η φόρμα έληξε. Δοκίμασε ξανά.", 400)
    message = "Η φόρμα έληξε και δεν στάλθηκε. Δοκίμασε ξανά."
    return render_template("login.html", error=message), 400


@app.errorhandler(HTTPException)
def http_error(error):
    """Στο API και τα λάθη είναι JSON. Στις σελίδες μένει το απλό μήνυμα."""
    if not request.path.startswith("/api/"):
        return error
    messages = {
        404: "Δεν βρέθηκε.",
        405: "Αυτή η μέθοδος δεν επιτρέπεται εδώ.",
        413: "Το αρχείο είναι πολύ μεγάλο.",
    }
    return api_error(messages.get(error.code, "Κάτι πήγε στραβά στον server."), error.code)


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"  # ο browser δεν μαντεύει τύπους
    response.headers["X-Frame-Options"] = "SAMEORIGIN"      # δεν μπαίνει σε ξένο site
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ---------- Δοκιμαστικά δεδομένα ----------

def add_demo_data():
    """Βάζει δοκιμαστικό λογαριασμό και άρθρα. Δεν σβήνει ποτέ τίποτα."""
    with app.app_context():
        db = get_db()
        if db.execute("SELECT id FROM users WHERE username = ?", (DEMO_USERNAME,)).fetchone():
            print(f"Ο λογαριασμός «{DEMO_USERNAME}» υπάρχει ήδη. Δεν άλλαξε τίποτα.")
            return

        cursor = db.execute("INSERT INTO users (username, password_hash) VALUES (?, ?)",
                            (DEMO_USERNAME, generate_password_hash(DEMO_PASSWORD)))
        author_id = cursor.lastrowid
        articles = json.loads((BASE_DIR / "demo_articles.json").read_text(encoding="utf-8"))
        for article in articles:
            image = None
            if article["image"]:
                # Αντίγραφο, ώστε η διαγραφή του άρθρου να μη σβήσει τη φωτογραφία του site.
                image = secrets.token_hex(16) + ".webp"
                shutil.copy(PUBLIC_DIR / "assets" / "slides" / article["image"], UPLOAD_DIR / image)
            db.execute("""INSERT INTO articles (title, body, image, author_id, created_at)
                          VALUES (?, ?, ?, ?, ?)""",
                       (article["title"], article["body"], image, author_id, article["date"]))
        db.commit()  # όλα μαζί: αν κάτι αποτύχει πριν, δεν μένει τίποτα μισό
    print(f"Μπήκαν {len(articles)} δοκιμαστικά άρθρα.")
    print(f"Username: {DEMO_USERNAME}")
    print(f"Κωδικός:  {DEMO_PASSWORD}")


# ---------- Εκκίνηση ----------

if __name__ == "__main__":
    if sys.argv[1:] == ["create-user"]:
        create_user()
    elif sys.argv[1:] == ["demo"]:
        add_demo_data()
    elif sys.argv[1:]:
        sys.exit("Άγνωστη εντολή. Υπάρχουν οι: create-user, demo")
    else:
        # 0.0.0.0: δέχεται συνδέσεις και έξω από το μηχάνημα, το χρειάζεται το Codespaces.
        app.run(host="0.0.0.0", port=8000, debug=False)
