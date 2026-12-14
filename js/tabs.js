// Κάνει ενεργό (τονισμένο) το tab που πατάς και σβήνει το «ενεργό» από όλα τα άλλα.
// Φόρτωσέ το μόνο στη σελίδα με τα tabs (π.χ. schedule.html), στο τέλος του <body>.
document.querySelectorAll(".tabs a").forEach((tab, i, tabs) => {
    tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
    });
});