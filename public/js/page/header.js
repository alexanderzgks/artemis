class SiteHeader extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <a class="skip-link" href="#main">Μετάβαση στο περιεχόμενο</a>

            <!-- ======== HEADER ======== -->
            <header class="site-header">
                <a class="site-logo" href="index.html">
                    <img src="assets/logo/artemis-logo.png" alt="Λογότυπο">
                    <span class="span-text">
                        <span class="span-one f-name"></span>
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
                        <button class="phone-btn" id="nav-email" type="button" aria-label="Αντιγραφή email ${SITE.email}">
                            <span class="before-hover" id="nav-copy-email">${SITE.email}</span>
                            <span class="after-hover" id="nav-text-email">Copy</span>
                        </button>
                        <button class="phone-btn" id="nav-phone" type="button" aria-label="Αντιγραφή τηλεφώνου ${SITE.phone}">
                            <span class="before-hover" id="nav-copy-phone">${SITE.phone}</span>
                            <span class="after-hover" id="nav-text-phone">Copy</span>
                        </button>
                        <a href="register.html" class="cta">Εγγραφή</a>
                    </div>
                    <p class="visually-hidden" id="nav-copy-status" role="status"></p>
                </nav>
            </header>`;

        this.querySelector(".f-name").textContent = SITE.name;

        // Αυτό βρίσκει την σελίδα στην οποία είμαστε αυτή την στιγμή
        let current = location.pathname.split("/").pop();
        if (current === "") current = "index.html";

        // Βάζει την κλάση active στο link που είμαστε και ουσαστικα στην css αλλάζουμε πως φαίνεται
        this.querySelectorAll(".header-nav a").forEach(link => {
            if (link.getAttribute("href") === current) {
                link.classList.add("active");
                link.setAttribute("aria-current", "page"); // το λέει και στους αναγνώστες οθόνης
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

        // Κλείνει το μενού όταν το focus φύγει από το header με Tab,
        // αλλιώς θα έκρυβε το στοιχείο της σελίδας που έχει το focus
        header.addEventListener('focusout', (e) => {
            if (e.relatedTarget && !header.contains(e.relatedTarget) && header.classList.contains('menu-open')) {
                toggle.click();
            }
        });

        // Αντιγραφή email / τηλεφώνου με κλικ
        this.setupCopy('#nav-email', '#nav-copy-email', '#nav-text-email');
        this.setupCopy('#nav-phone', '#nav-copy-phone', '#nav-text-phone');
    }

    setupCopy(btnSelector, valueSelector, labelSelector) {
        const btn = this.querySelector(btnSelector);
        const value = this.querySelector(valueSelector);
        const label = this.querySelector(labelSelector);
        const status = this.querySelector('#nav-copy-status');
        if (!btn || !value || !label) return;

        btn.addEventListener('click', async (e) => {
            e.preventDefault(); // να μην ανοίξει mail / κλήση

            const text = value.textContent.trim();

            try {
                await navigator.clipboard.writeText(text);
            } catch {
                // Εναλλακτικός τρόπος αν δεν υπάρχει https
                const temp = document.createElement('textarea');
                temp.value = text;
                document.body.appendChild(temp);
                temp.select();
                document.execCommand('copy');
                temp.remove();
                btn.focus(); // το focus επιστρέφει στο κουμπί
            }

            label.textContent = 'Copied!';
            status.textContent = `Αντιγράφηκε: ${text}`;
            btn.classList.add('copied');

            // Μετά από 1,5 δευτερόλεπτο επιστρέφει στο "Copy"
            setTimeout(() => {
                label.textContent = 'Copy';
                status.textContent = '';
                btn.classList.remove('copied');
            }, 1500);
        });
    }
}
customElements.define('site-header', SiteHeader);