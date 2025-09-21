import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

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

const form = document.getElementById('onboarding-form');
const feedbackContainer = document.getElementById('feedback-container');

document.addEventListener('DOMContentLoaded', () => {
    form.addEventListener('submit', handleOnboardingSubmit);
});

async function handleOnboardingSubmit(e) {
    e.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Genererer...';

    const brand = document.getElementById('product-brand').value;
    const model = document.getElementById('product-model').value;
    const safetyCheck = document.getElementById('safety-check').value;
    const functionalTest = document.getElementById('functional-test').value;

    try {
        // 1. Lagre det nye produktet i Firestore
        const docRef = await addDoc(collection(db, "products"), {
            brand: brand,
            model: model,
            dpp: {
                safety_check_status: safetyCheck,
                functional_test_summary: functionalTest,
                created_at: serverTimestamp(),
                dpp_version: "1.0"
            },
            status: 'available', // Set initial status
        });

        console.log("Nytt produkt lagret med ID: ", docRef.id);

        // 2. Vis bekreftelse til teknikeren
        displaySuccess(docRef.id);

        // 3. Reset skjemaet for neste produkt
        form.reset();

    } catch (error) {
        console.error("Feil ved lagring av produkt: ", error);
        displayError(error.message);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = 'Generer Digitalt Produktpass';
    }
}

function displaySuccess(productId) {
    feedbackContainer.innerHTML = `
        <div class="bg-green-900 border border-green-700 text-green-200 p-4 rounded-md">
            <h4 class="font-bold text-lg">Digitalt Produktpass (DPP) er opprettet!</h4>
            <p class="mt-1">Produktet har fått unik ID: <code class="font-mono bg-green-800 p-1 rounded">${productId}</code></p>
            <div class="mt-4 p-4 bg-white rounded-md flex justify-center">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent('https://skifter.no/dpp/' + productId)}" alt="QR Kode">
            </div>
            <p class="text-sm text-green-300 mt-2">Skriv ut og fest QR-koden på produktet.</p>
        </div>
    `;
}

function displayError(message) {
    feedbackContainer.innerHTML = `
        <div class="bg-red-900 border border-red-700 text-red-200 p-4 rounded-md">
            <h4 class="font-bold">Noe gikk galt</h4>
            <p>${message}</p>
        </div>
    `;
}
