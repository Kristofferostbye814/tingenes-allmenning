import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// --- FIREBASE KONFIGURASJON (ERSTATT MED DINE EGNE VERDIER) ---
const firebaseConfig = {
    apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
    authDomain: "skifter-dpp-pilot.firebaseapp.com",
    projectId: "skifter-dpp-pilot",
    storageBucket: "skifter-dpp-pilot.appspot.com",
    messagingSenderId: "981751931588",
    appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};

// --- INITIALISER FIREBASE ---
try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    console.log("Firebase er vellykket initialisert.");
    // Kjør hovedlogikken for applikasjonen
    runApp(db);
} catch (error) {
    console.error("Firebase initialiseringsfeil: ", error);
    displayStatusMessage("Kritisk feil: Kunne ikke koble til databasen.", true);
}

// --- HOVEDLOGIKK ---
function runApp(db) {
    const productForm = document.getElementById('product-form');
    const submitBtn = document.getElementById('submit-btn');
    const btnText = document.getElementById('btn-text');
    const btnLoader = document.getElementById('btn-loader');
    const statusMessage = document.getElementById('status-message');

    if (!productForm) {
        console.error("Skjemaet 'product-form' ble ikke funnet.");
        return;
    }

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        setLoadingState(true);

        // Hent data fra skjemaet
        const formData = new FormData(productForm);
        const productData = {
            brand: formData.get('brand'),
            model: formData.get('model'),
            serialNumber: formData.get('serialNumber'),
            productionYear: parseInt(formData.get('productionYear'), 10),
            qualityGrade: formData.get('qualityGrade'),
            technicianComment: formData.get('technicianComment'),
            status: formData.get('status'),
            createdAt: serverTimestamp(), // Legg til tidsstempel for opprettelse
            dpp_version: "1.0" // Versjonskontroll for datastruktur
        };

        try {
            // Skriv data til Firestore
            const docRef = await addDoc(collection(db, "products"), productData);
            console.log("Dokument skrevet med ID: ", docRef.id);
            
            displayStatusMessage(`Produktet ble vellykket registrert med ID: ${docRef.id}`, false);
            productForm.reset(); // Tøm skjemaet

        } catch (error) {
            console.error("Feil ved skriving til Firestore: ", error);
            displayStatusMessage("En feil oppstod under registrering. Prøv igjen.", true);
        } finally {
            setLoadingState(false);
        }
    });

    function setLoadingState(isLoading) {
        if (isLoading) {
            submitBtn.disabled = true;
            btnText.classList.add('hidden');
            btnLoader.classList.remove('hidden');
        } else {
            submitBtn.disabled = false;
            btnText.classList.remove('hidden');
            btnLoader.classList.add('hidden');
        }
    }

    function displayStatusMessage(message, isError) {
        statusMessage.textContent = message;
        statusMessage.className = isError ? 'error' : 'success';
        // Fjern meldingen etter 5 sekunder hvis det ikke er en feil
        if (!isError) {
            setTimeout(() => {
                statusMessage.textContent = '';
            }, 5000);
        }
    }
}
