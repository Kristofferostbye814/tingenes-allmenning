const ecosystemModules = [
    {
        name: "Kjøkkenet",
        description: "Et sentralt API for å administrere og spore alle produkter, deler og materialer gjennom hele deres livssyklus.",
        icon: "🔧"
    },
    {
        name: "Kundeportal",
        description: "En white-label portal for sluttbrukere som gir tilgang til reparasjon, ombruk og produkthistorikk.",
        icon: "👥"
    },
    {
        name: "Logistikk-API",
        description: "En standardisert tjeneste for å håndtere innsamling, transport og retur av produkter og deler.",
        icon: "🚚"
    },
    {
        name: "Digital Produktpass (DPP)",
        description: "Et sikkert og standardisert digitalt pass for hvert produkt, i tråd med kommende EU-krav.",
        icon: "📄"
    },
    {
        name: "Tinder for deler",
        description: "En markedsplass for å matche overskuddsdeler fra en aktør med behovet hos en annen.",
        icon: "♻️"
    }
];

class ModuleCard extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block; 
                }
                .card-header {
                    font-size: 1.5rem;
                    font-weight: 600;
                    color: var(--primary-color, #003366);
                    margin-bottom: 1rem;
                }
                .card-icon {
                    font-size: 2rem;
                    margin-right: 0.5rem;
                }
                .card-description {
                    font-size: 1rem;
                    line-height: 1.5;
                }
            </style>
            <div>
                <h3 class="card-header">
                    <span class="card-icon">${this.getAttribute('icon')}</span>
                    ${this.getAttribute('name')}
                </h3>
                <p class="card-description">${this.getAttribute('description')}</p>
            </div>
        `;
    }
}

customElements.define('module-card', ModuleCard);

document.addEventListener('DOMContentLoaded', () => {
    const container = document.querySelector('.module-container');
    ecosystemModules.forEach(module => {
        const card = document.createElement('module-card');
        card.setAttribute('name', module.name);
        card.setAttribute('description', module.description);
        card.setAttribute('icon', module.icon);
        container.appendChild(card);
    });
});
