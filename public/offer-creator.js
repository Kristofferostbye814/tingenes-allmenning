import { getFirestore, collection, addDoc, serverTimestamp, updateDoc, doc } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js';
import { app } from './firebase-config.js';

const db = getFirestore(app);
const auth = getAuth(app);

// DOM Elements
const backLink = document.getElementById('back-to-customer-profile');
const offerForm = document.getElementById('offer-form');
const marketPriceInput = document.getElementById('market-price');
const calculatedPriceSpan = document.getElementById('calculated-price');
const generateOfferButton = document.getElementById('generate-offer-button');
const generatedLinkSection = document.getElementById('generated-link-section');
const generatedUrlInput = document.getElementById('generated-url');
const copyButton = document.getElementById('copy-button');
const copyFeedback = document.getElementById('copy-feedback');

let customerId = null;
const COVERAGE_RATIO_K = 0.60; // Dekningsgrad satt til 60%

// --- AUTHENTICATION & INITIALIZATION ---
onAuthStateChanged(auth, user => {
    if (user) {
        const urlParams = new URLSearchParams(window.location.search);
        customerId = urlParams.get('customerId');
        if (!customerId) {
            alert('Mangler kunde-ID. Gå tilbake til CRM-siden og velg en kunde.');
            window.location.href = 'crm.html';
            return;
        }
        backLink.href = `customer-profile.html?id=${customerId}`;
    } else {
        window.location.href = 'auth.html';
    }
});

// --- PRICE CALCULATION PREVIEW ---
marketPriceInput.addEventListener('input', () => {
    const marketPrice = parseFloat(marketPriceInput.value) || 0;
    const monthlyPrice = calculateMonthlyPrice(marketPrice);
    calculatedPriceSpan.textContent = monthlyPrice;
});

function calculateMonthlyPrice(marketPrice) {
    if (marketPrice <= 0) {
        return 0;
    }
    const rawMonthlyPrice = (marketPrice * COVERAGE_RATIO_K) / 12;
    const roundedPrice = Math.ceil(rawMonthlyPrice / 10) * 10 - 1;
    return roundedPrice;
}

// --- FORM SUBMISSION ---
offerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    generateOfferButton.disabled = true;
    generateOfferButton.textContent = 'Genererer...';

    const brand = document.getElementById('product-brand').value;
    const model = document.getElementById('product-model').value;
    const marketPrice = parseFloat(marketPriceInput.value);

    const finalOfferPrice = calculateMonthlyPrice(marketPrice);
    // **NYTT: Beregn frikjøpspris**
    const buyoutPrice = marketPrice - (finalOfferPrice * 12);

    if (!brand || !model || isNaN(marketPrice) || marketPrice <= 0) {
        alert('Vennligst fyll ut alle felter med gyldige verdier.');
        generateOfferButton.disabled = false;
        generateOfferButton.textContent = 'Generer Tilbudslenke';
        return;
    }

    try {
        // 1. Create offer document
        const offerRef = await addDoc(collection(db, 'offers'), {
            customerId: customerId,
            product_brand: brand,
            product_model: model,
            market_price: marketPrice,
            offer_price: finalOfferPrice,
            // **NYTT: Lagre frikjøpspris**
            buyout_price: buyoutPrice, 
            status: 'draft', 
            created_timestamp: serverTimestamp(),
            coverage_ratio: COVERAGE_RATIO_K
        });

        // 2. Generate the unique URL
        const offerId = offerRef.id;
        const offerUrl = `${window.location.origin}/offer-viewer.html?id=${offerId}`;

        // 3. Display the link
        generatedUrlInput.value = offerUrl;
        generatedLinkSection.style.display = 'block';

        // 4. Update offer status to 'sent'
        await updateDoc(doc(db, 'offers', offerId), {
            status: 'sent'
        });

        generateOfferButton.textContent = 'Lenke Generert!';

    } catch (error) {
        console.error("Feil ved oppretting av tilbud:", error);
        alert("En feil oppstod. Kunne ikke generere tilbudslenke.");
        generateOfferButton.disabled = false;
        generateOfferButton.textContent = 'Generer Tilbudslenke';
    }
});

// --- COPY TO CLIPBOARD ---
copyButton.addEventListener('click', () => {
    generatedUrlInput.select();
    document.execCommand('copy');
    copyFeedback.textContent = 'Kopiert!';
    setTimeout(() => { copyFeedback.textContent = '' }, 2000);
});
