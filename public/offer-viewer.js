import { getFirestore, doc, getDoc, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js';
// ENDELIG KORREKT: Importer 'app' fra den eksisterende filen firebase-config.js
import { app } from './firebase-config.js'; 

const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

let currentOfferId = null;
let currentDppId = null;
let currentDeviations = [];

// --- DOM Elements ---
const offerCard = document.getElementById('offer-card');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('error-message');
const offerContent = document.getElementById('offer-content');
const offerIdEl = document.getElementById('offer-id');

// Content fields
const productDetails = document.getElementById('product-details');
const marketPriceDetails = document.getElementById('market-price-details');
const offerPriceDetails = document.getElementById('offer-price-details');
const buyoutPriceDetails = document.getElementById('buyout-price-details');
const totalPriceDetails = document.getElementById('total-price-details');

// --- NEW Acceptance Flow Elements ---
const acceptanceFlowSection = document.getElementById('acceptance-flow-section');
const conditionReportContainer = document.getElementById('condition-report-container');
const deviationsContainer = document.getElementById('deviations-container');
const responsibilityCheckbox = document.getElementById('responsibility-checkbox');
const acceptButton = document.getElementById('accept-button');
const acceptanceError = document.getElementById('acceptance-error');
const legacyContactSection = document.getElementById('legacy-contact-section');


document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    currentOfferId = urlParams.get('id');
    offerCard.style.display = 'block';

    setupAuthUI();

    if (currentOfferId) {
        offerIdEl.textContent = `Tilbuds-ID: ${currentOfferId}`;
        loadOffer(currentOfferId);
    } else {
        showError('Tilbuds-ID mangler. Lenken er ugyldig.');
    }
});

function setupAuthUI() {
    const loginButton = document.getElementById('login-button');
    const logoutButton = document.getElementById('logout-button');
    const userInfo = document.getElementById('user-info');
    
    loginButton.addEventListener('click', () => signInWithPopup(auth, provider).catch(err => console.error(err)));
    logoutButton.addEventListener('click', () => signOut(auth).catch(err => console.error(err)));

    onAuthStateChanged(auth, user => {
        if (user) {
            loginButton.classList.add('hidden');
            userInfo.classList.remove('hidden');
            document.getElementById('user-email').textContent = user.email;
            acceptanceFlowSection.classList.remove('hidden');
            legacyContactSection.classList.add('hidden');
        } else {
            loginButton.classList.remove('hidden');
            userInfo.classList.add('hidden');
            acceptanceFlowSection.classList.add('hidden');
            legacyContactSection.classList.remove('hidden');
        }
        checkAcceptanceState(); // Re-check button state on auth change
    });
}

async function loadOffer(id) {
    try {
        const offerRef = doc(db, 'offers', id);
        const offerSnap = await getDoc(offerRef);

        if (!offerSnap.exists()) {
            showError('Dette tilbudet finnes ikke eller er blitt slettet.');
            return;
        }
        
        const offer = offerSnap.data();
        currentDppId = offer.dppId; // Store DPP ID

        // Populate basic offer details
        productDetails.textContent = `${offer.product_brand} ${offer.product_model}`;
        marketPriceDetails.textContent = offer.market_price.toLocaleString('nb-NO');
        offerPriceDetails.textContent = offer.offer_price.toLocaleString('nb-NO');
        buyoutPriceDetails.textContent = offer.buyout_price.toLocaleString('nb-NO');
        const totalPrice = (offer.offer_price * 12) + offer.buyout_price;
        totalPriceDetails.textContent = totalPrice.toLocaleString('nb-NO');

        // Now fetch DPP details for the condition report
        if (currentDppId) {
            const dppRef = doc(db, 'products_dpp', currentDppId);
            const dppSnap = await getDoc(dppRef);
            if (dppSnap.exists()) {
                const dpp = dppSnap.data();
                const deviations = dpp.circularity?.condition_deviations;
                if (deviations && deviations.length > 0) {
                    currentDeviations = deviations;
                    renderDeviations(deviations);
                }
            }
        } else {
             console.log("Offer does not have a linked DPP ID.");
        }

        setupAcceptanceListeners();

        // Show content
        loader.style.display = 'none';
        offerContent.style.display = 'block';

    } catch (error) {
        console.error("Error fetching data: ", error);
        showError('En teknisk feil oppstod. Kunne ikke laste tilbudet.');
    }
}

function renderDeviations(deviations) {
    conditionReportContainer.classList.remove('hidden');
    deviationsContainer.innerHTML = ''; 
    deviations.forEach((text, index) => {
        const checkboxId = `deviation-checkbox-${index}`;
        const template = `
            <label for="${checkboxId}" class="flex items-start p-3 rounded-lg hover:bg-gray-100 cursor-pointer">
                <input type="checkbox" id="${checkboxId}" class="deviation-checkbox h-5 w-5 rounded bg-gray-200 border-gray-400 text-blue-600 focus:ring-blue-500 shrink-0 mt-0.5">
                <span class="ml-3 text-gray-700">${text}</span>
            </label>
        `;
        deviationsContainer.innerHTML += template;
    });
}

function setupAcceptanceListeners() {
    acceptanceFlowSection.addEventListener('change', checkAcceptanceState);
    acceptButton.addEventListener('click', handleAcceptance);
}

function checkAcceptanceState() {
    const user = auth.currentUser;
    if (!user) {
        acceptButton.disabled = true;
        return;
    }

    const deviationCheckboxes = document.querySelectorAll('.deviation-checkbox');
    const allDeviationsChecked = [...deviationCheckboxes].every(box => box.checked);
    const responsibilityChecked = responsibilityCheckbox.checked;

    if (allDeviationsChecked && responsibilityChecked) {
        acceptButton.disabled = false;
        acceptanceError.textContent = '';
    } else {
        acceptButton.disabled = true;
        if (currentDeviations.length > 0 && !allDeviationsChecked) {
             acceptanceError.textContent = 'Vennligst godkjenn alle punkter i tilstandsrapporten.';
        } else {
             acceptanceError.textContent = 'Du må bekrefte at du forstår ditt ansvar.';
        }
    }
}

async function handleAcceptance() {
    const user = auth.currentUser;
    if (!user || !currentOfferId) {
        showError("Kan ikke fullføre. Prøv å laste siden på nytt.");
        return;
    }

    const agreementData = {
        offerId: currentOfferId,
        dppId: currentDppId || null,
        accepted_deviations: currentDeviations,
        timestamp: serverTimestamp(),
        userId: user.uid,
        userEmail: user.email
    };

    acceptButton.disabled = true;
    acceptButton.textContent = 'Behandler...';

    try {
        const customerRef = doc(db, 'customers', user.uid);
        const agreementsCollection = collection(customerRef, 'agreements');
        await addDoc(agreementsCollection, agreementData);

        // --- SUCCESS UI ---
        document.getElementById('acceptance-flow-section').innerHTML = `
            <div class="text-center p-6 bg-green-50 rounded-lg ring-1 ring-green-400">
                <h2 class="text-2xl font-bold text-green-800">Takk for din bestilling!</h2>
                <p class="mt-3 text-gray-700">Avtalen er loggført. Vi tar kontakt for betaling og levering.</p>
                 <p class="mt-2 text-xs text-gray-500">Ref: ${currentOfferId}</p>
            </div>
        `;

    } catch (error) {
        console.error("Error logging agreement: ", error);
        showError(`En feil oppsto under lagring av avtalen: ${error.message}`);
        acceptButton.disabled = false;
        acceptButton.textContent = 'Aksepter og betal med Vipps';
    }
}

function showError(message) {
    loader.style.display = 'none';
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    offerContent.style.display = 'none';
}
