// Κουμπί παύσης για τις φωτογραφίες της αρχικής.
// WCAG 2.2.2: ό,τι κινείται πάνω από 5 δευτερόλεπτα πρέπει να σταματάει.
document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector(".slides-toggle");
    const slides = document.querySelector(".welcome-slides");
    if (!button || !slides) return;

    button.addEventListener("click", () => {
        const paused = slides.classList.toggle("paused");
        button.querySelector("i").className = paused ? "ri-play-fill" : "ri-pause-fill";
        button.querySelector(".slides-toggle-text").textContent = paused ? "Αναπαραγωγή" : "Παύση";
    });
});
