import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// --- FIREBASE KONFIGURASJON ---
const firebaseConfig = {
    apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
    authDomain: "skifter-dpp-pilot.firebaseapp.com",
    projectId: "skifter-dpp-pilot",
    storageBucket: "skifter-dpp-pilot.appspot.com",
    messagingSenderId: "981751931588",
    appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// --- UI ELEMENTER ---
const dppContainer = document.getElementById('dpp-container');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');

document.addEventListener('DOMContentLoaded', () => {
    loadProductData();
});

async function loadProductData() {
    const productId = getProductIdFromUrl();

    if (!productId) {
        showErrorState();
        return;
    }

    try {
        const docRef = doc(db, "products", productId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const product = docSnap.data();
            populateDpp(product, productId);
            showDppContainer();
        } else {
            console.log("No such document!");
            showErrorState();
        }
    } catch (error) {
        console.error("Error getting document:", error);
        showErrorState();
    }
}

function getProductIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id'); // URL vil være f.eks. dpp.html?id=XYZ
}

function populateDpp(product, productId) {
    document.getElementById('product-title').textContent = `${product.brand} ${product.model}`;
    document.getElementById('product-status').textContent = product.status === 'available' ? 'Tilgjengelig for leie' : 'Utleid';
    document.getElementById('product-safety-check').textContent = product.dpp.safety_check_status || 'Ikke spesifisert';
    document.getElementById('product-functional-test').textContent = product.dpp.functional_test_summary || 'Ikke spesifisert';
    document.getElementById('product-id').textContent = productId;

    const rentButton = document.getElementById('rent-button');
    if (product.status !== 'available') {
        rentButton.disabled = true;
        rentButton.textContent = 'Produktet er for øyeblikket utleid';
        rentButton.classList.add('bg-gray-600', 'hover:bg-gray-600', 'cursor-not-allowed');
        rentButton.classList.remove('bg-yellow-500', 'hover:bg-yellow-600');
    }

    // Event listener for leieknappen kan legges til her for neste user story
    rentButton.addEventListener('click', () => {
        // Her vil Vipps-integrasjonen starte
        console.log(`Starter leieprosess for produkt: ${productId}`);
        window.location.href = `vipps-flow.html?productId=${productId}`; // Neste steg
    });
}

function showDppContainer() {
    dppContainer.classList.remove('hidden');
    loadingState.classList.add('hidden');
    errorState.classList.add('hidden');
}

function showErrorState() {
    errorState.classList.remove('hidden');
    loadingState.classList.add('hidden');
    dppContainer.classList.add('hidden');
}
