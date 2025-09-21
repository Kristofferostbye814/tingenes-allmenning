document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (productId) {
        document.getElementById('product-id').textContent = productId;
        await fetchAndRenderDpp(productId);
    } else {
        handleNoProductId();
    }
});

async function fetchAndRenderDpp(productId) {
    try {
        const mockData = {
            identification: {
                product_name: "Kraftig Bærbar PC",
                product_category: "Elektronikk",
                manufacturer: "TechCorp"
            },
            circularity: {
                repair_score: 8.2,
                carbon_footprint: 150,
                condition_deviations: [
                    "Liten ripe på lokket, øvre høyre hjørne.",
                    "Batterikapasitet er målt til 89% av opprinnelig.",
                    "Noe slitasje på 'A'-tasten, men fullt funksjonell."
                ]
            },
            pricing: {
                monthly_rent: 499,
                buyout_price: 3500
            }
        };
        renderDpp(mockData);
    } catch (error) {
        console.error("Error processing DPP data:", error);
        handleGenericError(error.message);
    }
}

function renderDpp(data) {
    document.getElementById('product-name').textContent = data.identification.product_name || 'Ikke tilgjengelig';
    document.getElementById('product-category').textContent = data.identification.product_category || 'Ikke tilgjengelig';
    document.getElementById('manufacturer').textContent = data.identification.manufacturer || 'Ikke tilgjengelig';
    document.getElementById('repair-score').textContent = data.circularity.repair_score ? `${data.circularity.repair_score} / 10` : 'N/A';
    document.getElementById('carbon-footprint').textContent = data.circularity.carbon_footprint ? `${data.circularity.carbon_footprint} kgCO2e` : 'N/A';

    if (data.circularity.condition_deviations && data.circularity.condition_deviations.length > 0) {
        document.getElementById('condition-report-section').classList.remove('hidden');
        renderDeviations(data.circularity.condition_deviations);
    }

    document.getElementById('price-monthly-rent').textContent = data.pricing.monthly_rent || '-';
    document.getElementById('price-buyout').textContent = data.pricing.buyout_price || '-';
    
    setupAcceptanceListeners();
}

function renderDeviations(deviations) {
    const container = document.getElementById('deviations-container');
    container.innerHTML = '';
    deviations.forEach((text, index) => {
        const checkboxId = `deviation-checkbox-${index}`;
        const template = `
            <label for="${checkboxId}" class="flex items-start p-3 rounded-lg bg-gray-900/50 hover:bg-gray-700/50 cursor-pointer transition-colors">
                <input type="checkbox" id="${checkboxId}" class="acceptance-checkbox h-5 w-5 rounded bg-gray-700 border-gray-600 text-yellow-500 focus:ring-yellow-600 shrink-0 mt-1">
                <span class="ml-3 text-sm text-gray-300">${text}</span>
            </label>
        `;
        container.innerHTML += template;
    });
}

function setupAcceptanceListeners() {
    const allCheckboxes = document.querySelectorAll('.acceptance-checkbox');
    allCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', checkAcceptanceState);
    });

    // KORREKSJON: Legg til klikk-lytter for hovedknappen
    const acceptButton = document.getElementById('accept-button');
    acceptButton.addEventListener('click', handleAcceptance);

    checkAcceptanceState();
}

function checkAcceptanceState() {
    const acceptButton = document.getElementById('accept-button');
    const errorMessage = document.getElementById('acceptance-error');
    const allCheckboxes = document.querySelectorAll('.acceptance-checkbox');
    const allChecked = Array.from(allCheckboxes).every(box => box.checked);

    if (allChecked) {
        acceptButton.disabled = false;
        errorMessage.textContent = '';
    } else {
        acceptButton.disabled = true;
        errorMessage.textContent = 'Alle avvik og betingelser må godkjennes.';
    }
}

function handleAcceptance() {
    const acceptButton = document.getElementById('accept-button');
    acceptButton.disabled = true;
    acceptButton.textContent = 'Behandler...';

    // Simulerer neste steg (f.eks. Vipps-integrasjon)
    // I en ekte applikasjon ville dette vært et API-kall.
    setTimeout(() => {
        const acceptanceSection = document.querySelector('.sticky.top-8');
        acceptanceSection.innerHTML = `
            <div class="text-center p-6 bg-green-900/50 rounded-lg ring-1 ring-green-500">
                <h2 class="text-2xl font-bold text-green-300">Takk!</h2>
                <p class="mt-3 text-gray-300">Leieavtalen er bekreftet. Du vil motta detaljer for betaling og levering.</p>
            </div>
        `;
    }, 1000);
}

// Feilhåndteringsfunksjoner
function handleNoProductId() {
    const mainContent = document.getElementById('dpp-main-content');
    mainContent.innerHTML = `<div class="text-center p-8 bg-gray-800 rounded-lg lg:col-span-3"><h2 class="text-2xl font-bold text-red-500">Feil: Ingen Produkt-ID</h2><p class="mt-2 text-gray-400">Legg til <code class="bg-gray-700 p-1 rounded">?id=DIN_PRODUKT_ID</code> i URL-en.</p></div>`;
}

function handleGenericError(message) {
    const mainContent = document.getElementById('dpp-main-content');
    mainContent.innerHTML = `<div class="text-center p-8 bg-gray-800 rounded-lg lg:col-span-3"><h2 class="text-2xl font-bold text-red-500">Teknisk Feil</h2><p class="mt-2 text-gray-400">Kunne ikke laste data. Prøv igjen senere.</p><p class="mt-4 text-xs text-gray-600 font-mono">${message}</p></div>`;
}
