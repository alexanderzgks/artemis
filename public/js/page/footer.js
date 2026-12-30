class SiteFooter extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <footer class="site-footer">
                <div class="container footer-top">
                    <strong class="f-name"></strong>
                    <p class="f-contact"></p>
                    <p>© 2026 Ν.Γ.Σ. Άρτεμις '78</p>
                </div>
            </footer>`;

        // textContent prevents a bad user from running their own code on the page.
        // If the data comes from a database and an attacker manages to change it,
        // textContent inserts it as plain text instead of parsing it as HTML.
        // So even if the attacker injects code (e.g. <img src=x onerror="...">),
        // it is displayed as a harmless string and is never executed.
        this.querySelector(".f-name").textContent = SITE.name;
        this.querySelector(".f-contact").textContent =
            `${SITE.address} · ${SITE.phone} · ${SITE.email}`;
    }
}
customElements.define("site-footer", SiteFooter);