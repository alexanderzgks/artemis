// ==========================================================
//  <site-contact-form> - contact form with strict validation
//  Sends to Formspree with fetch (the user stays on the page)
// ==========================================================

// Put your own Formspree URL here
const FORM_ENDPOINT = "https://formspree.io/f/mbgyaepe";

// Allowed groups (the form only accepts these values)
const GROUPS = [
    "Δεν είμαι σίγουρος/η",
    "Μικρή Πισίνα (5–7)",
    "Ακαδημίες Μεγάλης Πισίνας (8–11)",
    "Προαγωνιστική (12–13)",
    "Αγωνιστική (14+)"
];

// Limits
const LIMITS = {
    nameMin: 5,
    nameMax: 60,
    emailMax: 100,
    messageMin: 5,
    messageMax: 1000,
    maxLinks: 1,          // spam usually contains many links
    minSecondsOnPage: 3   // bots submit instantly
};

// Colors for messages (inline, so no CSS file changes are needed)
const COLOR_ERROR = "#c0392b";
const COLOR_SUCCESS = "#1e8449";

// ---------- Validation rules ----------
// Each function returns an error message, or "" if the value is valid.

function checkName(value) {
    const v = value.trim().replace(/\s+/g, " ");
    if (!v) return "Συμπλήρωσε το ονοματεπώνυμό σου.";
    if (v.length < LIMITS.nameMin) return "Το ονοματεπώνυμο είναι πολύ μικρό.";
    if (v.length > LIMITS.nameMax) return `Έως ${LIMITS.nameMax} χαρακτήρες.`;
    // Letters only (Greek or Latin), spaces, hyphen, apostrophe, dot
    if (!/^[\p{L}\s'.-]+$/u.test(v)) return "Χρησιμοποίησε μόνο γράμματα.";
    if (v.split(" ").length < 2) return "Γράψε όνομα και επώνυμο.";
    return "";
}

function normalizePhone(value) {
    // Remove spaces, dashes, dots and the +30 / 0030 prefix
    return value.replace(/[\s.-]/g, "").replace(/^(\+30|0030)/, "");
}

function checkPhone(value) {
    if (!value.trim()) return ""; // optional field
    const v = normalizePhone(value);
    // Greek number: 10 digits, landline starts with 2, mobile with 69
    if (!/^(2\d{9}|69\d{8})$/.test(v)) {
        return "Βάλε έγκυρο ελληνικό τηλέφωνο (10 ψηφία, π.χ. 69xxxxxxxx).";
    }
    return "";
}

function checkEmail(value) {
    const v = value.trim();
    if (!v) return "Συμπλήρωσε το email σου.";
    if (v.length > LIMITS.emailMax) return "Το email είναι πολύ μεγάλο.";
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return "Το email δεν είναι έγκυρο.";
    return "";
}

function checkGroup(value) {
    if (!GROUPS.includes(value)) return "Διάλεξε τμήμα από τη λίστα.";
    return "";
}

function checkMessage(value) {
    const v = value.trim();
    if (!v) return "Γράψε το μήνυμά σου.";
    if (v.length < LIMITS.messageMin) return `Τουλάχιστον ${LIMITS.messageMin} χαρακτήρες.`;
    if (v.length > LIMITS.messageMax) return `Έως ${LIMITS.messageMax} χαρακτήρες.`;
    const links = (v.match(/https?:\/\/|www\./gi) || []).length;
    if (links > LIMITS.maxLinks) return "Το μήνυμα έχει πολλά links.";
    return "";
}

// field name -> validation function
const RULES = {
    name: checkName,
    phone: checkPhone,
    email: checkEmail,
    group: checkGroup,
    message: checkMessage
};

// ---------- Component ----------

class SiteContactForm extends HTMLElement {
    connectedCallback() {
        // Static template only: no variables from users inside innerHTML
        this.innerHTML = `
            <section class="form-card">
                <h2>Στείλε μας μήνυμα</h2>
                <p>Θα σου απαντήσουμε το συντομότερο. Τα πεδία με * είναι υποχρεωτικά.</p>

                <form novalidate>
                    <div class="form-row">
                        <div class="field">
                            <label for="name">Ονοματεπώνυμο <span aria-hidden="true">*</span></label>
                            <input id="name" name="name" type="text" autocomplete="name"
                                placeholder="π.χ. Μαρία Παπαδοπούλου" maxlength="${LIMITS.nameMax}" required>
                            <p class="field-error" id="name-error" aria-live="polite" hidden></p>
                        </div>
                        <div class="field">
                            <label for="phone">Τηλέφωνο (προαιρετικό)</label>
                            <input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel"
                                placeholder="69..." maxlength="20">
                            <p class="field-error" id="phone-error" aria-live="polite" hidden></p>
                        </div>
                    </div>

                    <div class="field">
                        <label for="email">Email <span aria-hidden="true">*</span></label>
                        <input id="email" name="email" type="email" autocomplete="email"
                            placeholder="you@email.com" maxlength="${LIMITS.emailMax}" required>
                        <p class="field-error" id="email-error" aria-live="polite" hidden></p>
                    </div>

                    <div class="field">
                        <label for="group">Για ποιο τμήμα ενδιαφέρεσαι;</label>
                        <select id="group" name="group"></select>
                        <p class="field-error" id="group-error" aria-live="polite" hidden></p>
                    </div>

                    <div class="field">
                        <label for="message">Μήνυμα <span aria-hidden="true">*</span></label>
                        <textarea id="message" name="message" placeholder="Γράψε την ερώτησή σου..."
                            maxlength="${LIMITS.messageMax}" required></textarea>
                        <p class="field-error" id="message-error" aria-live="polite" hidden></p>
                    </div>

                    <input type="hidden" name="_subject" value="Νέο μήνυμα από το site του Άρτεμις '78">

                    <!-- Honeypot: hidden from people, bots fill it in -->
                    <div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden">
                        <label for="_gotcha">Μην το συμπληρώσεις</label>
                        <input id="_gotcha" name="_gotcha" type="text" tabindex="-1" autocomplete="off">
                    </div>

                    <button class="btn btn-primary" type="submit">Αποστολή μηνύματος</button>
                    <p class="form-status" role="status"></p>
                </form>
            </section>`;

        this.form = this.querySelector("form");
        this.button = this.querySelector("button[type=submit]");
        this.status = this.querySelector(".form-status");
        this.loadedAt = Date.now();

        this.fillGroups();

        // Inline style for error messages (no CSS file changes)
        for (const p of this.querySelectorAll(".field-error")) {
            p.style.cssText = `color:${COLOR_ERROR};font-size:0.85rem;margin:4px 0 0`;
        }
        this.status.style.marginTop = "12px";
        this.status.style.fontWeight = "500";

        // Check a field when the user leaves it,
        // and re-check while typing once it has shown an error
        for (const name of Object.keys(RULES)) {
            const field = this.form.elements[name];
            field.setAttribute("aria-describedby", `${name}-error`);
            field.addEventListener("blur", () => this.validateField(name));
            field.addEventListener("input", () => {
                if (field.getAttribute("aria-invalid") === "true") this.validateField(name);
            });
        }

        this.form.addEventListener("submit", (e) => this.handleSubmit(e));
    }

    // Options are built with textContent, not innerHTML
    fillGroups() {
        const select = this.form.elements.group;
        for (const g of GROUPS) {
            const opt = document.createElement("option");
            opt.value = g;
            opt.textContent = g;
            select.appendChild(opt);
        }
    }

    // Validates one field and shows / clears its error. Returns true if valid.
    validateField(name) {
        const field = this.form.elements[name];
        const error = RULES[name](field.value);
        const errorEl = this.querySelector(`#${name}-error`);

        errorEl.textContent = error;
        errorEl.hidden = !error;
        field.setAttribute("aria-invalid", error ? "true" : "false");
        field.style.borderColor = error ? COLOR_ERROR : "";
        return !error;
    }

    validateAll() {
        let firstInvalid = null;
        for (const name of Object.keys(RULES)) {
            const ok = this.validateField(name);
            if (!ok && !firstInvalid) firstInvalid = this.form.elements[name];
        }
        if (firstInvalid) firstInvalid.focus();
        return !firstInvalid;
    }

    setStatus(text, type) {
        this.status.textContent = text;
        this.status.style.color = type === "error" ? COLOR_ERROR
                                : type === "success" ? COLOR_SUCCESS : "";
    }

    async handleSubmit(e) {
        e.preventDefault();
        this.setStatus("");

        // Bot checks: honeypot filled, or submitted too fast
        const tooFast = (Date.now() - this.loadedAt) / 1000 < LIMITS.minSecondsOnPage;
        if (this.form.elements._gotcha.value || tooFast) {
            // Pretend it worked so the bot doesn't retry
            this.setStatus("Το μήνυμα στάλθηκε!", "success");
            this.form.reset();
            return;
        }

        if (!this.validateAll()) {
            this.setStatus("Διόρθωσε τα πεδία που έχουν μήνυμα λάθους.", "error");
            return;
        }

        // Send cleaned-up values
        const data = new FormData(this.form);
        data.set("name", data.get("name").trim().replace(/\s+/g, " "));
        data.set("email", data.get("email").trim());
        data.set("message", data.get("message").trim());
        const phone = data.get("phone").trim();
        data.set("phone", phone ? normalizePhone(phone) : "-");

        this.button.disabled = true;
        this.button.textContent = "Αποστολή...";

        try {
            const res = await fetch(FORM_ENDPOINT, {
                method: "POST",
                body: data,
                headers: { Accept: "application/json" }
            });

            if (res.ok) {
                this.form.reset();
                this.loadedAt = Date.now();
                this.setStatus("Το μήνυμα στάλθηκε! Θα σου απαντήσουμε το συντομότερο.", "success");
            } else {
                this.setStatus("Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο.", "error");
            }
        } catch {
            this.setStatus("Δεν υπάρχει σύνδεση. Έλεγξε το internet σου και δοκίμασε ξανά.", "error");
        } finally {
            this.button.disabled = false;
            this.button.textContent = "Αποστολή μηνύματος";
            // Όσο ήταν ανενεργό το κουμπί, χάθηκε το focus του πληκτρολογίου
            if (document.activeElement === document.body) this.button.focus();
        }
    }
}

customElements.define("site-contact-form", SiteContactForm);