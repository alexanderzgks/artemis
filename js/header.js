class SiteHeader extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <!-- ======== HEADER ======== -->
            <header class="site-header">
                <a class="site-logo" href="index.html">
                    <img src="assets/header/artemis-logo.png" alt="Άρτεμης '78 Ναυταθλητικός Γ.Σ. Νίκαιας">
                    <span class="span-text">
                        <span class="span-one">${SITE.name}</span>
                        <span class="span-two">Ναυταθλητικός Γ.Σ. Νίκαιας</span>
                    </span>
                </a>

                <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-menu"
                aria-label="Άνοιγμα μενού">
                    <span></span>
                    <span></span>
                    <span></span>
                </button>

                <nav class="header-nav" id="main-menu" aria-label="Κύριο μενού">
                    <ul>
                        <li><a href="index.html">Αρχική</a></li>
                        <li><a href="about.html">Ο σύλλογος</a></li>
                        <li><a href="schedule.html">Πρόγραμμα</a></li>
                        <li><a href="contact.html">Επικοινωνία</a></li>
                        <li><a href="blog.html">Blog</a></li>
                    </ul>

            
                    <div class="header-actions">
                        <a href="mailto:${SITE.email}" class="phone-btn" aria-label="Email ${SITE.email}">
                            <span>${SITE.email}</span>
                        </a>
                        <a href="tel:${SITE.phone}" class="phone-btn" aria-label="Τηλέφωνο ${SITE.phone}">
                            <span>${SITE.phone}</span>
                        </a>
                        <a href="register.html" class="cta">Εγγραφή</a>
                    </div>
                </nav>
            </header>`;

        // Αυτό βρίσκει την σελίδα στην οποία είμαστε αυτή την στιγμή
        let current = location.pathname.split("/").pop();
        if (current === "") current = "index.html";

        // Βάζει την κλάση active στο link που είμαστε και ουσαστικα στην css αλλάζουμε πως φαίνεται
        this.querySelectorAll(".header-nav a").forEach(link => {
            if (link.getAttribute("href") === current) {
                link.classList.add("active");
            }
        });

        // Το querySelector βρίσκει το πρώτο στοιχείο της σελίδας που ταιριάζει με έναν CSS selector
        const toggle = document.querySelector('.menu-toggle');
        const header = document.querySelector('.site-header');

        // Ανοίγει και κλείνει το menu
        toggle.addEventListener('click', () => {
            const open = header.classList.toggle('menu-open');
            toggle.setAttribute('aria-expanded', open);
            toggle.setAttribute('aria-label', open ? 'Κλείσιμο μενού' : 'Άνοιγμα μενού');
        });

        // Κλείνει το μενού όταν πατάς escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && header.classList.contains('menu-open')) {
                toggle.click();
                toggle.focus();
            }
        });

        console.log("Header");

    }
}
customElements.define('site-header', SiteHeader);