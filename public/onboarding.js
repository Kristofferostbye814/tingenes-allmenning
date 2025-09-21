import { initializeFirebase } from './firebase-module.js';
import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    getDocs,
    doc,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
    const app = initializeFirebase();
    const auth = getAuth(app);
    const db = getFirestore(app);

    // Page elements
    const authGate = document.getElementById('auth-gate');
    const onboardingContent = document.getElementById('onboarding-content');
    const productTypeSelect = document.getElementById('product-type-select');
    const conditionSelect = document.getElementById('condition-select');
    const onboardingForm = document.getElementById('onboarding-form');
    const registerButton = document.getElementById('register-button');
    const resultSection = document.getElementById('result-section');
    const resultFeedback = document.getElementById('result-feedback');
    const qrCodeContainer = document.getElementById('qr-code-container');
    const generatedUid = document.getElementById('generated-uid');

    onAuthStateChanged(auth, user => {
        if (user) {
            showOnboardingContent();
            populateProductTypes();
        } else {
            showAuthGate();
        }
    });

    function showOnboardingContent() {
        authGate.style.display = 'none';
        onboardingContent.style.display = 'block';
    }

    function showAuthGate() {
        authGate.style.display = 'block';
        onboardingContent.style.display = 'none';
    }

    async function populateProductTypes() {
        try {
            const querySnapshot = await getDocs(collection(db, "product_types"));
            productTypeSelect.innerHTML = '<option value="" disabled selected>Velg produkttype...</option>'; // Reset
            querySnapshot.forEach((doc) => {
                const productType = doc.data();
                const option = document.createElement('option');
                option.value = doc.id;
                option.textContent = `${productType.name} (${productType.manufacturer})`;
                option.dataset.gtin = productType.gtin; // Store GTIN for later use
                productTypeSelect.appendChild(option);
            });
        } catch (error) {
            console.error("Error fetching product types: ", error);
            productTypeSelect.innerHTML = '<option value="" disabled selected>Feil ved lasting</option>';
        }
    }

    onboardingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        registerButton.disabled = true;
        registerButton.textContent = 'Registrerer...';

        const selectedProductTypeId = productTypeSelect.value;
        const selectedCondition = conditionSelect.value;
        const selectedOption = productTypeSelect.options[productTypeSelect.selectedIndex];
        const gtin = selectedOption.dataset.gtin;

        if (!selectedProductTypeId || !gtin) {
            alert('Vennligst velg en gyldig produkttype.');
            registerButton.disabled = false;
            registerButton.textContent = 'Registrer Enhet og Generer QR';
            return;
        }

        try {
            const newSerialNumber = await runTransaction(db, async (transaction) => {
                const productTypeRef = doc(db, "product_types", selectedProductTypeId);
                const productTypeDoc = await transaction.get(productTypeRef);

                if (!productTypeDoc.exists()) {
                    throw "Product type document does not exist!";
                }

                const lastSerialNumber = productTypeDoc.data().last_serial_number || 0;
                const newSerialNumber = lastSerialNumber + 1;

                transaction.update(productTypeRef, { last_serial_number: newSerialNumber });

                const newProductRef = doc(collection(db, "products_dpp"));
                const newProductUID = `/01/${gtin}/21/${newSerialNumber}`;
                
                transaction.set(newProductRef, {
                    uid: newProductUID,
                    product_type_ref: productTypeRef,
                    status: 'available',
                    condition: selectedCondition,
                    created_timestamp: serverTimestamp()
                });

                return newSerialNumber; // Return for display purposes
            });

            // --- Transaction Successful ---
            displayResults(gtin, newSerialNumber);

        } catch (error) {
            console.error("Transaction failed: ", error);
            alert("Registreringen feilet. Vennligst prøv igjen. Feil: " + error);
        } finally {
            registerButton.disabled = false;
            registerButton.textContent = 'Registrer Enhet og Generer QR';
        }
    });

    function displayResults(gtin, serialNumber) {
        const uid = `/01/${gtin}/21/${serialNumber}`;
        const fullUrl = `https://skifter.no/dpp${uid}`;
        
        resultFeedback.textContent = 'Enhet ble registrert med hell!';
        generatedUid.textContent = fullUrl;

        // Generate QR Code
        qrCodeContainer.innerHTML = ""; // Clear previous QR code
        new QRCode(qrCodeContainer, {
            text: fullUrl,
            width: 128,
            height: 128,
            correctLevel : QRCode.CorrectLevel.H
        });

        resultSection.style.display = 'block';
        onboardingForm.reset();
    }
});
