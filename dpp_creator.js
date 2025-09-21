import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js';
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js';

const firebaseConfig = {
  projectId: "skifter-dpp-pilot",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91",
  storageBucket: "skifter-dpp-pilot.firebasestorage.app",
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  messagingSenderId: "981751931588"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('dpp-creator-form');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        // 1. Hent alle verdier fra skjemaet
        const productId = document.getElementById('productId').value;
        const productCategory = document.getElementById('productCategory').value;
        const manufacturer = document.getElementById('manufacturer').value;
        const carbonFootprint = parseFloat(document.getElementById('carbonFootprint').value);
        const repairScore = parseFloat(document.getElementById('repairScore').value);

        if (!productId) {
            alert('Produkt ID er påkrevd!');
            return;
        }

        // 2. Bygg data-objektet
        const newDppData = {
            productId: productId,
            productCategory: productCategory,
            complianceStatus: "PENDING_DATA", // Default status
            lastUpdated: serverTimestamp(),
            dppData: {
                identification: {
                     manufacturer: manufacturer,
                     // Sett standardverdier for ikke-utfylte felt for å unngå feil
                     batch: 'N/A',
                     manufacturingDate: 'N/A',
                     dataCarrierUrl: '#',
                },
                sustainability: {
                     carbonFootprintKgCO2e: carbonFootprint,
                     energyConsumptionKWh: null, // Ikke i skjema foreløpig
                },
                circularity: {
                     repairabilityScore: repairScore,
                     expectedLifetime: 'N/A', // Ikke i skjema foreløpig
                     recyclingInstructionsUrl: '#',
                },
                materials: [] // La stå tom foreløpig
            }
        };

        try {
            // 3. Skriv til Firestore
            const newDppRef = doc(db, 'products_dpp_registry', productId);
            await setDoc(newDppRef, newDppData);

            alert('Produktpass opprettet!');
            
            // Omdiriger til den nye detaljsiden
            window.location.href = `dpp_viewer.html?productId=${productId}`;

        } catch (error) {
            console.error("Feil ved lagring av produktpass: ", error);
            alert("En feil oppstod. Kunne ikke lagre produktpasset.");
        }
    });
});
