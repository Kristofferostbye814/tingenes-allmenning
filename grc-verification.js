import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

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

const GRC_STATUS_MAP = {
    VERIFIED: { text: 'Verifisert', color: 'text-green-400', icon: '&#10003;' },
    OVERDUE: { text: 'Forfalt', color: 'text-red-400', icon: '&#9888;' },
    UPCOMING: { text: 'Kommende', color: 'text-yellow-400', icon: '&#8987;' }
};

document.addEventListener('DOMContentLoaded', async () => {
    await renderGrcChecks();
});

async function renderGrcChecks() {
    const container = document.getElementById('grc-checks-container');
    container.innerHTML = '<div class="text-gray-400">Laster GRC-status...</div>';

    try {
        const docRef = doc(db, "dashboard_data", "system_status");
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().governance_checks) {
            const checks = docSnap.data().governance_checks;
            container.innerHTML = ''; // Clear loading message

            checks.forEach(check => {
                const card = createGrcCard(check);
                container.appendChild(card);
            });
        } else {
            container.innerHTML = '<div class="card p-6 text-center text-red-400">Kunne ikke laste GRC sjekkpunkter.</div>';
        }
    } catch (error) {
        console.error("Feil ved lasting av GRC-data:", error);
        container.innerHTML = `<div class="card p-6 text-center text-red-400">En feil oppstod: ${error.message}</div>`;
    }
}

function createGrcCard(check) {
    const statusInfo = GRC_STATUS_MAP[check.status] || { text: check.status, color: 'text-gray-400', icon: '' };
    const lastVerifiedDate = check.last_verified ? new Date(check.last_verified.seconds * 1000).toLocaleString('no-NO') : 'Aldri';

    const card = document.createElement('div');
    card.className = 'card p-4 flex justify-between items-center';

    card.innerHTML = `
        <div>
            <h3 class="text-lg font-bold text-white">${check.title}</h3>
            <p class="text-sm ${statusInfo.color}">${statusInfo.icon} ${statusInfo.text} (Kilde: ${check.source})</p>
            <p class="text-xs text-gray-500 mt-1">Sist verifisert: ${lastVerifiedDate}</p>
        </div>
        <div>
            ${check.status === 'OVERDUE' ? 
                `<button data-id="${check.id}" class="grc-verify-btn bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 px-4 rounded transition-colors duration-200">Verifiser Nå</button>` : 
                ''
            }
        </div>
    `;

    const button = card.querySelector('.grc-verify-btn');
    if (button) {
        button.addEventListener('click', async (e) => {
            const checkId = e.target.getAttribute('data-id');
            await verifyGrcCheck(checkId, card);
        });
    }

    return card;
}

async function verifyGrcCheck(checkId, cardElement) {
    console.log(`Forsøker å verifisere GRC sjekkpunkt: ${checkId}`);
    const button = cardElement.querySelector('button');
    button.disabled = true;
    button.textContent = 'Verifiserer...';

    try {
        const docRef = doc(db, "dashboard_data", "system_status");
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
            throw new Error("system_status-dokumentet finnes ikke.");
        }

        const currentChecks = docSnap.data().governance_checks || [];
        const checkToUpdate = currentChecks.find(c => c.id === checkId);

        if (!checkToUpdate) {
            throw new Error(`Sjekkpunkt med ID ${checkId} ble ikke funnet.`);
        }

        // Lag den nye versjonen av sjekkpunktet
        const updatedCheck = {
            ...checkToUpdate,
            status: 'VERIFIED',
            last_verified: new Date() // Bruker lokal tid, men Firestore vil konvertere til timestamp
        };
        
        // Bygg en ny array der det gamle sjekkpunktet er erstattet med det nye
        const newChecksArray = currentChecks.map(c => c.id === checkId ? updatedCheck : c);

        // Oppdater hele feltet i Firestore
        await updateDoc(docRef, {
            governance_checks: newChecksArray
        });

        console.log(`GRC sjekkpunkt ${checkId} er verifisert.`);
        
        // Oppdater UI for å reflektere endringen umiddelbart
        await renderGrcChecks();

    } catch (error) {
        console.error("Feil under verifisering:", error);
        button.disabled = false;
        button.textContent = 'Verifiser Nå';
        alert(`Kunne ikke verifisere sjekkpunktet: ${error.message}`);
    }
}
