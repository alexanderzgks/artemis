// Κοινά για το blog.js και το article.js: λήψη δεδομένων, ημερομηνία,
// και τα δοκιμαστικά άρθρα της λειτουργίας επίδειξης.

const MONTHS = ["ΙΑΝ", "ΦΕΒ", "ΜΑΡ", "ΑΠΡ", "ΜΑΪ", "ΙΟΥΝ",
    "ΙΟΥΛ", "ΑΥΓ", "ΣΕΠ", "ΟΚΤ", "ΝΟΕ", "ΔΕΚ"];

const DEMO_ARTICLES = [
    {
        id: 1,
        title: "Δοκιμαστικό άρθρο με φωτογραφία",
        image: "assets/slides/petalouda.webp",
        date: "2026-12-20T10:00:00Z",
        body: "Αυτό είναι ένα δοκιμαστικό άρθρο. Δείχνει πώς θα φαίνονται τα νέα της ομάδας όταν υπάρχει φωτογραφία.\n\nΚάθε κενή γραμμή στο κείμενο ξεκινά μια νέα παράγραφο."
    },
    {
        id: 2,
        title: "Δοκιμαστικό άρθρο χωρίς φωτογραφία",
        image: null,
        date: "2026-11-15T10:00:00Z",
        body: "Η φωτογραφία είναι προαιρετική. Όταν λείπει, το κείμενο πιάνει όλο τον χώρο της.\n\nΤα πραγματικά άρθρα τα γράφει η γραμματεία από τη σελίδα διαχείρισης."
    },
    {
        id: 3,
        title: "Ένα ακόμα δοκιμαστικό άρθρο",
        image: "assets/slides/diadromes.webp",
        date: "2026-10-05T09:00:00Z",
        body: "Το τρίτο δοκιμαστικό άρθρο δείχνει πώς στοιχίζονται τα νέα το ένα κάτω από το άλλο, με τα πιο πρόσφατα πρώτα."
    }
];

// Επιστρέφει { demo, status, data }.
// Αν δεν υπάρχει server, είτε αποτυγχάνει το fetch είτε έρχεται σελίδα HTML
// (GitHub Pages). Και στις δύο περιπτώσεις μπαίνουμε σε λειτουργία επίδειξης.
async function getJson(url) {
    try {
        const response = await fetch(url, { headers: { Accept: "application/json" } });
        const type = response.headers.get("Content-Type") || "";
        if (!type.includes("application/json")) return { demo: true };
        return { demo: false, status: response.status, data: await response.json() };
    } catch {
        return { demo: true };
    }
}

// Φτιάχνει ένα στοιχείο. Το κείμενο μπαίνει με textContent, οπότε κώδικας
// μέσα σε άρθρο εμφανίζεται ως απλό κείμενο και δεν εκτελείται.
function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

// Ημερομηνία σε στήλη: μήνας, γραμμή, μεγάλη ημέρα, έτος (ώρα Ελλάδας)
function createDate(isoDate) {
    const date = new Date(isoDate);
    const zone = { timeZone: "Europe/Athens" };
    const part = (options) => new Intl.DateTimeFormat("en-US", { ...options, ...zone }).format(date);

    const time = createElement("time", "news-date");
    time.dateTime = isoDate;

    // Οι αναγνώστες οθόνης ακούν ολόκληρη την ημερομηνία
    const full = new Intl.DateTimeFormat("el-GR", { dateStyle: "long", ...zone }).format(date);
    time.append(createElement("span", "visually-hidden", full));

    const visible = createElement("span", "news-date-parts");
    visible.setAttribute("aria-hidden", "true");
    visible.append(
        createElement("span", "news-month", MONTHS[Number(part({ month: "numeric" })) - 1]),
        createElement("span", "news-day", part({ day: "2-digit" }).padStart(2, "0")),
        createElement("span", "news-year", part({ year: "numeric" }))
    );
    time.append(visible);
    return time;
}

function showDemoNote() {
    document.querySelector("#demo-note").textContent =
        "Λειτουργία επίδειξης: ο server δεν είναι διαθέσιμος και τα άρθρα είναι δοκιμαστικά.";
}
