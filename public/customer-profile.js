import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js';
import { app } from './firebase-config.js';

const db = getFirestore(app);
const auth = getAuth(app);

// DOM Elements
const loader = document.getElementById('loader');
const profileContent = document.getElementById('profile-content');
const customerNameHeading = document.getElementById('customer-name-heading');
const customerPhoneSubheading = document.getElementById('customer-phone-subheading');
const createOfferButton = document.getElementById('create-offer-button');
const offerHistoryList = document.getElementById('offer-history-list');

let customerId = null;

// Check auth state
onAuthStateChanged(auth, user => {
    if (user) {
        // Get customer ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        customerId = urlParams.get('id');

        if (customerId) {
            loadCustomerProfile(customerId);
            loadOfferHistory(customerId); // Future-proofing
        } else {
            showError('Ingen kunde-ID funnet i URL.');
        }
    } else {
        window.location.href = 'auth.html';
    }
});

async function loadCustomerProfile(id) {
    loader.style.display = 'block';
    profileContent.style.display = 'none';

    try {
        const docRef = doc(db, 'customers', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const customer = docSnap.data();

            // Populate profile details
            customerNameHeading.textContent = customer.name || 'Navn ikke angitt';
            customerPhoneSubheading.textContent = customer.phone_number;

            // Set the link for the create offer button
            createOfferButton.href = `offer-creator.html?customerId=${id}`;

            // Show content
            profileContent.style.display = 'block';
        } else {
            showError('Fant ikke kunden.');
        }
    } catch (error) {
        console.error("Error loading customer: ", error);
        showError('En feil oppstod under lasting av kundeprofil.');
    } finally {
        loader.style.display = 'none';
    }
}

// Placeholder function for loading offer history (Oppgave 4 - Fremtidig utvidelse)
async function loadOfferHistory(customerId) {
    // This is where we would query the 'offers' collection
    // for offers where 'customer_id' matches our customerId.
    // For now, we just update the UI to indicate no offers are loaded yet.
    const offerHistoryLoader = document.getElementById('offer-history-loader');
    offerHistoryLoader.style.display = 'none'; // Hide loader, show default message
}

function showError(message) {
    loader.style.display = 'none';
    profileContent.innerHTML = `<div class="card p-6 text-center text-red-400">${message}</div>`;
    profileContent.style.display = 'block';
}
