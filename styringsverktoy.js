
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// Konfigurasjon og initialisering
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

/**
 * Renderer DPP Compliance Dashboard basert på sanntidsdata fra Firestore.
 * @param {object} overviewData - dpp_compliance_overview-kartet fra Firestore.
 */
function renderDppCompliance(overviewData) {
    const container = document.getElementById('dpp-category-overview');
    if (!container) {
        console.error("Kritisk feil: Finner ikke container for DPP Compliance Dashboard (#dpp-category-overview).");
        return;
    }

    if (!overviewData || Object.keys(overviewData).length === 0) {
        container.innerHTML = `<p class="text-gray-400">Venter på compliance-data fra Firestore...</p>`;
        return;
    }

    let html = '';
    const sortedCategories = Object.keys(overviewData).sort(); 

    for (const category of sortedCategories) {
        const data = overviewData[category];
        const total = data.total_products || 0;
        const compliant = data.compliant_products || 0;
        
        const deadlineStr = data.deadline.replace(/-/g, '/');
        const deadline = new Date(deadlineStr);
        const today = new Date();
        
        const utcDeadline = Date.UTC(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
        const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

        const daysRemaining = Math.floor((utcDeadline - utcToday) / (1000 * 60 * 60 * 24));
        const percentage = total > 0 ? ((compliant / total) * 100).toFixed(0) : 0;
        
        const countdownText = daysRemaining >= 0 
            ? `<span class="font-bold text-yellow-300">Tidsfrist om ${daysRemaining} dager</span>` 
            : `<span class="font-bold text-red-400">Frist utløpt</span>`;
        
        html += `
            <div class="category-item space-y-3 border-t border-gray-700 pt-4 first:border-t-0 first:pt-0">
                <div class="flex justify-between items-center">
                    <h3 class="text-lg font-semibold capitalize text-white">${category}</h3>
                    <span class="text-sm text-gray-400">${countdownText}</span>
                </div>
                <div>
                    <p class="text-sm text-gray-300 mb-1">
                        Datakompletthet: <strong class="text-white">${compliant} / ${total}</strong>
                    </p>
                    <div class="w-full bg-gray-600 rounded-full h-2.5">
                        <div class="bg-blue-500 h-2.5 rounded-full" style="width: ${percentage}%" title="${percentage}% komplett"></div>
                    </div>
                </div>
                <a href="compliance_details.html?category=${category}" class="text-blue-400 hover:text-blue-300 transition-colors text-sm font-medium">Vis produkter med manglende data &rarr;</a>
            </div>
        `;
    }

    container.innerHTML = html;
}


/**
 * Renderer GRC (Governance, Risk, Compliance) modulen.
 * @param {Array} checks - En liste med governance-sjekkpunkter.
 */
function renderGRC(checks) {
    const container = document.getElementById('grc-container');
    if (!container) return;
    container.innerHTML = ''; 

    const allChecks = checks || [];

    const statusConfig = {
        VERIFIED: { style: 'text-green-400' },
        PENDING: { style: 'text-yellow-400' },
        OVERDUE: { style: 'text-red-400', background: 'bg-red-900/50' }
    };

    allChecks.forEach(check => {
        const config = statusConfig[check.status] || statusConfig.PENDING;
        const item = document.createElement('div');
        item.className = `grc-item flex items-center justify-between p-2 rounded-lg ${config.background || ''}`;
        item.innerHTML = `
            <p class="text-sm font-semibold text-white">${check.title}</p>
            <span class="text-sm font-medium ${config.style}">${check.status}</span>
        `;
        container.appendChild(item);
    });
}

// Hoved-event listener som lytter på endringer i Firestore og oppdaterer UI
document.addEventListener('DOMContentLoaded', () => {
    const systemStatusRef = doc(db, "dashboard_data", "system_status");

    onSnapshot(systemStatusRef, (doc) => {
        if (doc.exists()) {
            const data = doc.data();
            
            // Oppdater DPP Compliance Dashboard
            if (data.dpp_compliance_overview) {
                renderDppCompliance(data.dpp_compliance_overview);
            } else {
                 const container = document.getElementById('dpp-category-overview');
                 if(container) container.innerHTML = `<p class="text-yellow-400">Mangler 'dpp_compliance_overview' i databasen.</p>`;
            }

            // Oppdater GRC-modul
            if (data.governance_checks) {
                renderGRC(data.governance_checks);
            }
            
        } else {
            console.log("Systemstatus-dokumentet ble ikke funnet!");
            const dppContainer = document.getElementById('dpp-category-overview');
            if(dppContainer) dppContainer.innerHTML = `<p class="text-red-500">Klarte ikke laste systemstatus.</p>`;
        }
    });
});
