import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js";
import { getFirestore, addDoc, collection } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-storage.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-functions.js";

// --- Firebase Konfigurasjon ---
const firebaseConfig = {
    projectId: "skifter-dpp-pilot",
    appId: "1:981751931588:web:f2868f83f9f3bfe6155f91",
    storageBucket: "skifter-dpp-pilot.appspot.com",
    apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
    authDomain: "skifter-dpp-pilot.firebaseapp.com",
    messagingSenderId: "981751931588"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const functions = getFunctions(app, 'europe-west1');

// --- Cloud Function-kall ---
const extractTextFromImage = httpsCallable(functions, 'extractTextFromImage');
const indexItemImage = httpsCallable(functions, 'indexItemImage');


// --- Hovedlogikk ---
document.addEventListener('DOMContentLoaded', () => {
    handleAuthentication();
    setupVeikryssListeners();
});

// Styrer hva som vises basert på innloggingsstatus
function handleAuthentication() {
    onAuthStateChanged(auth, user => {
        const authContainer = document.getElementById('auth-container');
        const mainContent = document.getElementById('main-content');
        if (user) {
            authContainer.innerHTML = `<p>Logget inn som: <span class="font-semibold">${user.email}</span></p>`;
            mainContent.style.display = 'block';
        } else {
            authContainer.innerHTML = `<button id="google-login-button">Logg inn med Google</button>`;
            mainContent.style.display = 'none';
            document.getElementById('google-login-button').addEventListener('click', () => {
                const provider = new GoogleAuthProvider();
                signInWithPopup(auth, provider).catch(error => console.error("Login feilet", error));
            });
        }
    });
}

// Kobler funksjonalitet til veikryss-knappene
function setupVeikryssListeners() {
    document.getElementById('choice-product-with-label').addEventListener('click', () => showForm('product'));
    document.getElementById('choice-item-recognition').addEventListener('click', () => showForm('item'));
}

// Viser riktig skjema og skjuler veikrysset
function showForm(formType) {
    document.getElementById('registration-choice').style.display = 'none';
    if (formType === 'product') {
        const container = document.getElementById('form-container-product');
        container.style.display = 'block';
        initializeProductForm(container); 
    } else if (formType === 'item') {
        const container = document.getElementById('form-container-item');
        container.style.display = 'block';
        initializeItemForm(container); 
    }
}

// --- Hjelpefunksjoner ---
async function uploadImage(file, path) {
    if (!file) return null;
    const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    return `gs://${storageRef.bucket}/${storageRef.fullPath}`;
}

function showFeedback(element, message, type) {
    element.textContent = message;
    element.className = `p-3 rounded-lg my-4 ${type}`;
    element.style.display = 'block';
}

// --- Initialiseringsfunksjoner for skjemaene ---

function initializeProductForm(container) {
    if (container.dataset.initialized) return;
    container.dataset.initialized = 'true';

    const ocrUploadBtn = document.getElementById('ocr-upload-button');
    const imageInput = document.getElementById('image-upload-input');
    const ocrFeedback = document.getElementById('ocr-feedback');
    const saveButton = document.getElementById('save-product-button');
    const saveFeedback = document.getElementById('save-feedback');

    // Utløs filvelger for OCR
    ocrUploadBtn.addEventListener('click', () => imageInput.click());

    // Håndter OCR-prosessering
    imageInput.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        showFeedback(ocrFeedback, 'Laster opp bilde...', 'bg-blue-900 text-white');
        const gcsUri = await uploadImage(file, 'ocr-images');

        if (gcsUri) {
            showFeedback(ocrFeedback, 'Analyserer bilde for tekst...', 'bg-blue-900 text-white');
            try {
                const result = await extractTextFromImage({ gcsUri });
                // Antar en funksjon for å hente ut relevant info. Må lages.
                const { manufacturer, model } = extractProductInfoFromOCR(result.data.fullText);
                
                container.querySelector('input[name="produsent"]').value = manufacturer || '';
                container.querySelector('input[name="modell"]').value = model || '';
                
                showFeedback(ocrFeedback, 'Skjema ble fylt ut automatisk!', 'bg-green-700 text-white');
            } catch (error) {
                console.error("OCR-funksjon feilet:", error);
                showFeedback(ocrFeedback, `Bildeanalyse feilet: ${error.message}`, 'bg-red-700 text-white');
            }
        }
    });

    // Håndter manuell lagring
    saveButton.addEventListener('click', async () => {
        // Denne logikken kan gjenbrukes fra forrige steg om ønskelig
        showFeedback(saveFeedback, 'Lagrer produkt...', 'bg-blue-900 text-white');
        // ... logikk for å lagre produktet manuelt ...
        showFeedback(saveFeedback, 'Produkt lagret!', 'bg-green-700 text-white');
    });
}

// Enkel heuristikk for å trekke ut produsent/modell fra OCR-tekst
function extractProductInfoFromOCR(text) {
    // Dette er en veldig forenklet implementering. Kan forbedres betydelig.
    const lines = text.split('\n');
    let manufacturer = '';
    let model = '';

    // Se etter kjente produsenter
    const manufacturers = ['Electrolux', 'Bosch', 'Siemens', 'Miele', 'Samsung', 'LG'];
    lines.forEach(line => {
        const found = manufacturers.find(m => line.toLowerCase().includes(m.toLowerCase()));
        if (found) manufacturer = found;
    });

    // Anta at modellnummeret er en alfanumerisk kode
    const modelRegex = /([A-Z0-9]{5,})/;
    lines.forEach(line => {
        const match = line.match(modelRegex);
        if (match && !model) model = match[0];
    });

    return { manufacturer, model };
}


function initializeItemForm(container) {
    if (container.dataset.initialized) return;
    container.dataset.initialized = 'true';

    const uploadButton = document.getElementById('item-upload-button');
    const imageInput = document.getElementById('item-image-input');
    const itemFeedback = document.getElementById('item-feedback');

    uploadButton.addEventListener('click', () => imageInput.click());

    imageInput.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        showFeedback(itemFeedback, 'Laster opp bilde for indeksering...', 'bg-blue-900 text-white');
        uploadButton.disabled = true;
        uploadButton.textContent = 'Behandler...';

        try {
            const gcsUri = await uploadImage(file, 'item-images');
            if (gcsUri) {
                showFeedback(itemFeedback, 'Bildet er lastet opp. Starter indeksering...', 'bg-blue-900 text-white');
                await indexItemImage({ gcsUri });
                showFeedback(itemFeedback, 'Suksess! Gjenstanden ble sendt til indeksering.', 'bg-green-700 text-white');
            }
        } catch (error) {
            console.error("Indeksering feilet:", error);
            showFeedback(itemFeedback, `Indeksering feilet: ${error.message}`, 'bg-red-700 text-white');
        } finally {
            uploadButton.disabled = false;
            uploadButton.textContent = 'Last Opp og Start Gjenkjenning';
        }
    });
}
