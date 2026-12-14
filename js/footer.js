class SiteFooter extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <footer class="site-footer">
                <div class="container footer-top">
                    <strong>${SITE.name}</strong>
                    <p>${SITE.address} · ${SITE.phone}· ${SITE.email}</p>
                    <p> © 2026 Ν.Γ.Σ. Άρτεμις '78 </p>
                </div>
            </footer>`;

            console.log("Footer");
    }
}
customElements.define("site-footer", SiteFooter);