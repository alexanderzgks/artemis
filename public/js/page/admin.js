// Διαχείριση άρθρων: στέλνει τις αλλαγές στο API με fetch.
// Οι πραγματικοί έλεγχοι γίνονται στον server.

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const form = document.querySelector("#article-form");
const formErrors = document.querySelector("#form-errors");
const listErrors = document.querySelector("#list-errors");

// ---------- Μηνύματα ----------

function showError(box, text, needsLogin) {
    const message = document.createElement("p");
    message.className = "form-error";
    message.textContent = text;

    // Σε νέα καρτέλα, για να μη χαθεί ό,τι έχει γραφτεί στη φόρμα
    if (needsLogin) {
        const link = document.createElement("a");
        link.href = "login.html";
        link.target = "_blank";
        link.textContent = "Άνοιξε τη σύνδεση σε νέα καρτέλα";
        message.append(" ", link, " και μετά δοκίμασε ξανά εδώ.");
    }
    box.replaceChildren(message);
    box.focus();
}

// Μετά από επιτυχία η σελίδα φορτώνει ξανά, για να ενημερωθεί η λίστα.
// Το μήνυμα περιμένει στο sessionStorage μέχρι να ανοίξει η νέα σελίδα.
function reloadWithMessage(text) {
    sessionStorage.setItem("message", text);
    location.href = "admin.html";
}

const savedMessage = sessionStorage.getItem("message");
if (savedMessage) {
    const success = document.querySelector("#success");
    success.className = "form-success";
    success.textContent = savedMessage;
    sessionStorage.removeItem("message");
}

// ---------- Επικοινωνία με το API ----------

// Παίρνει φρέσκο CSRF token πριν από κάθε αλλαγή. Έτσι δουλεύει και αν ο
// χρήστης έκανε στο μεταξύ νέα σύνδεση σε άλλη καρτέλα.
async function getCsrfToken() {
    const response = await fetch("admin.html");
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    return page.querySelector("[name=csrf_token]").value;
}

// Επιστρέφει true αν πέτυχε. Αλλιώς δείχνει το λάθος στο box.
async function callApi(method, url, data, box) {
    try {
        const token = await getCsrfToken();
        const response = await fetch(url, {
            method: method,
            headers: { "X-CSRFToken": token },
            body: data
        });
        if (response.ok) return true;

        const result = await response.json();
        showError(box, result.error, response.status === 401);
    } catch {
        showError(box, "Δεν υπάρχει απάντηση από τον server. Δοκίμασε ξανά.");
    }
    return false;
}

// ---------- Δημοσίευση και επεξεργασία ----------

form.addEventListener("submit", async (e) => {
    e.preventDefault(); // δεν αλλάζει σελίδα, το στέλνουμε εμείς

    const image = document.querySelector("#image").files[0];
    if (image && image.size > IMAGE_MAX_BYTES) {
        showError(formErrors, "Η εικόνα είναι μεγαλύτερη από 5 MB.");
        return;
    }

    const id = form.dataset.id; // υπάρχει μόνο στην επεξεργασία
    const button = form.querySelector("button[type=submit]");
    formErrors.replaceChildren();
    button.disabled = true; // να μη σταλεί δύο φορές

    const ok = id
        ? await callApi("PUT", `api/articles/${id}`, new FormData(form), formErrors)
        : await callApi("POST", "api/articles", new FormData(form), formErrors);

    if (ok) reloadWithMessage(id ? "Οι αλλαγές αποθηκεύτηκαν." : "Το άρθρο δημοσιεύτηκε.");
    else button.disabled = false;
});

// ---------- Διαγραφή ----------

document.querySelectorAll(".btn-danger").forEach(button => {
    button.addEventListener("click", async () => {
        if (!confirm(`Να διαγραφεί οριστικά το άρθρο «${button.dataset.title}»;`)) return;

        listErrors.replaceChildren();
        button.disabled = true;
        const ok = await callApi("DELETE", `api/articles/${button.dataset.id}`, null, listErrors);

        if (ok) reloadWithMessage("Το άρθρο διαγράφηκε.");
        else button.disabled = false;
    });
});
