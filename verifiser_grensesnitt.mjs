
// verifiser_grensesnitt.mjs
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';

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

// Data som simuleres fra tekniker.html
const productData = {
    brand: "TestMester",
    model: "Verifikator 9000",
    serialNumber: "TM-V9K-2024-Q3-001",
    productionYear: 2024,
    qualityGrade: "A",
    technicianComment: "Ende-til-ende test av tekniker-grensesnitt. Systemet fungerer som forventet.",
    status: "available",
    createdAt: serverTimestamp(),
    dpp_version: "1.0"
};

try {
    const docRef = await addDoc(collection(db, "products"), productData);
    // Dette simulerer suksessmeldingen i grensesnittet
    console.log(`SUCCESS: Frontend confirmation received. Document ID: ${docRef.id}`);
    process.exit(0); // Vellykket
} catch (error) {
    // Dette simulerer feilmeldingen
    console.error(`ERROR: Frontend error reported. Details: ${error}`);
    process.exit(1); // Feil
}
