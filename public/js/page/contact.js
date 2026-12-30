class SiteContact extends HTMLElement {
    connectedCallback() {
        this.innerHTML = `
            <section>
                <h2>Στοιχεία επικοινωνίας</h2>
                <ul class="info-list">
                    <li>
                        <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></span>
                        <div>
                            <span class="label">Διεύθυνση</span>
                            <p class="f-address"></p>
                        </div>
                    </li>
                    <li>
                        <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
                        <div>
                            <span class="label">Τηλέφωνο</span>
                            <p class="f-phone"></p>
                        </div>
                    </li>
                    <li>
                        <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg></span>
                        <div>
                            <span class="label">Email</span>
                            <p class="f-email"></p>
                        </div>
                    </li>
                    <li>
                        <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span>
                        <div>
                            <span class="label">Γραμματεία</span>
                            <p>Δευτέρα έως Παρασκευή από τις 16:30 μ.μ. έως τις 19:30 μ.μ. </p>
                        </div>
                    </li>
                </ul>

                <iframe class="map" title="Χάρτης: Κολυμβητήριο «Ο Πλάτων»"
                    src="https://maps.google.com/maps?q=Κολυμβητήριο%20Ο%20Πλάτων%20Νίκαια&output=embed"
                    loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
            </section>
        `;

        this.querySelector(".f-address").textContent = SITE.address;
        this.querySelector(".f-phone").textContent = SITE.phone;
        this.querySelector(".f-email").textContent = SITE.email;
    }
}
customElements.define("site-contact", SiteContact);