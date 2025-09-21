
import { db } from './firebase-module.js';
import { doc, onSnapshot, collection, query, where } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-functions.js";

document.addEventListener('DOMContentLoaded', function() {
    const functions = getFunctions();

    // --- MASTER SNAPSHOT FOR SYSTEM_STATUS ---
    const systemStatusRef = doc(db, "dashboard_data", "system_status");
    onSnapshot(systemStatusRef, (doc) => {
        const loader = document.getElementById('dpp-loader');
        const content = document.getElementById('dpp-content');
        if (loader) loader.classList.add('hidden');
        if (content) content.classList.remove('hidden');

        if (doc.exists()) {
            const data = doc.data();
            
            // Update DPP Compliance Donut Chart
            if (data.dpp_compliance_overview) {
                updateDppComplianceDashboard(data.dpp_compliance_overview);
            }
            
            // **NYTT**: Update Automated GRC Status
            if (data.dpp_grc_status) {
                renderDppGrcStatus(data.dpp_grc_status);
            } else {
                 renderDppGrcStatus(null); // Send null for å vise en venter/ingen data-melding
            }

        } else {
            console.log("system_status document does not exist!");
            // Vis en feilmelding til brukeren i UI for begge seksjoner
            renderDppCompliance(0, 0, 0);
            renderDppGrcStatus(null);
        }
    });

    // --- RENDER FUNCTIONS ---

    function updateDppComplianceDashboard(overviewData) {
        let totalCompliant = 0;
        let totalProducts = 0;
        for (const category in overviewData) {
            totalCompliant += overviewData[category].compliant_products;
            totalProducts += overviewData[category].total_products;
        }
        const totalCompliancePercentage = totalProducts > 0 ? (totalCompliant / totalProducts) * 100 : 0;
        renderDppCompliance(totalCompliancePercentage, totalCompliant, totalProducts);
    }

    function renderDppCompliance(percentage, compliantCount, totalCount) {
        const percentageEl = document.getElementById('dpp-compliance-percentage');
        const progressRing = document.getElementById('dpp-progress-ring');
        const summaryText = document.getElementById('dpp-summary-text');
        const actionList = document.getElementById('dpp-action-list');

        if (percentageEl) percentageEl.textContent = `${Math.round(percentage)}%`;
        if (progressRing) progressRing.style.strokeDasharray = `${percentage}, 100`;
        if (summaryText) summaryText.textContent = `${compliantCount} av ${totalCount} produkter er 100% compliant.`;
        if (actionList) {
            actionList.innerHTML = '<li>Detaljert produktliste er fjernet for ytelse.</li>';
        }
    }
    
    // **NY funksjon for å rendre automatisert GRC status**
    function renderDppGrcStatus(grcData) {
        const container = document.getElementById('dpp-grc-container');
        if (!container) return;

        if (!grcData) {
            container.innerHTML = '<p class="text-sm text-gray-500">Venter på første GRC-sjekk...</p>';
            return;
        }

        const createChecklistItem = (label, status) => {
            const isVerified = status === 'VERIFIED';
            const statusColor = isVerified ? 'text-green-400' : 'text-red-400';
            const icon = isVerified 
                ? `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>`
                : `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" /></svg>`;
            
            return `
                <div class="flex items-center justify-between text-sm">
                    <span class="flex items-center">${icon} ${label}</span>
                    <span class="font-bold ${statusColor}">${status}</span>
                </div>
            `;
        };

        let html = '';
        html += createChecklistItem('UID Standard', grcData.uid_standard_check);
        html += createChecklistItem('Obligatorisk Dataformat', grcData.data_format_check);

        const lastRunDate = grcData.last_run ? new Date(grcData.last_run.seconds * 1000).toLocaleString('no-NO') : 'Aldri';
        const failingCount = grcData.failing_products_count || 0;
        
        html += `<div class="mt-3 pt-3 border-t border-gray-700/50 text-xs text-gray-500">`;
        if (failingCount > 0) {
             html += `<p class="text-yellow-400">${failingCount} produkter feiler validering.</p>`;
        } else {
            html += `<p>Alle produkter er validert OK.</p>`;
        }
        html += `<p>Sist kjørt: ${lastRunDate}</p></div>`;

        container.innerHTML = html;
    }

    // --- EXISTING LABEL PRODUCTION LOGIC (uendret) ---
    const labelQuery = query(collection(db, "products_dpp"));
    onSnapshot(labelQuery, (snapshot) => {
        let needsLabelCount = 0;
        let inProductionCount = 0;

        snapshot.forEach(doc => {
            const product = doc.data();
            if (product.label_status === 'NEEDS_LABEL') {
                needsLabelCount++;
            }
            if (product.label_status === 'LABEL_IN_PRODUCTION') {
                inProductionCount++;
            }
        });

        renderLabelProductionCenter(needsLabelCount, inProductionCount);
    }, (error) => console.error("Error getting label production data: ", error));


    function renderLabelProductionCenter(needsLabelCount, inProductionCount) {
        const needsLabelCountEl = document.getElementById('needs-label-count');
        const startPrintJobButton = document.getElementById('start-print-job-button');
        const pendingJobsContainer = document.getElementById('pending-jobs-container');
        const jobStatusContainer = document.getElementById('job-status-container');
        const confirmCompletionButton = document.getElementById('confirm-completion-button');

        if (needsLabelCountEl) {
            needsLabelCountEl.textContent = needsLabelCount;
        }

        if (inProductionCount > 0) {
            if (pendingJobsContainer) pendingJobsContainer.classList.remove('hidden');
            if (jobStatusContainer) {
                jobStatusContainer.innerHTML = `<p class="text-white">Current print job: <span class="font-bold">${inProductionCount}</span> products.</p><div id="download-link-container"></div>`;
            }
            if (startPrintJobButton) {
                startPrintJobButton.disabled = true;
                startPrintJobButton.classList.add('opacity-50', 'cursor-not-allowed');
                startPrintJobButton.textContent = 'Print Job in Progress';
            }
            if (confirmCompletionButton) confirmCompletionButton.disabled = false;

        } else {
            if (pendingJobsContainer) pendingJobsContainer.classList.add('hidden');
            if (startPrintJobButton) {
                startPrintJobButton.disabled = needsLabelCount === 0;
                if (needsLabelCount === 0) {
                    startPrintJobButton.classList.add('opacity-50', 'cursor-not-allowed');
                    startPrintJobButton.textContent = 'No Products to Label';
                } else {
                    startPrintJobButton.classList.remove('opacity-50', 'cursor-not-allowed');
                    startPrintJobButton.textContent = 'Start New Print Job';
                }
            }
            if (confirmCompletionButton) confirmCompletionButton.disabled = true;
        }
    }

    const startPrintJobButton = document.getElementById('start-print-job-button');
    if (startPrintJobButton) {
        startPrintJobButton.addEventListener('click', () => {
            if (startPrintJobButton.disabled) return;
            
            startPrintJobButton.textContent = 'Generating Job...';
            startPrintJobButton.disabled = true;

            const startJob = httpsCallable(functions, 'startLabelProductionJob');
            startJob()
                .then(result => {
                    if (result.data.status === 'success' && result.data.downloadUrl) {
                        const linkContainer = document.getElementById('download-link-container');
                        if(linkContainer) {
                            linkContainer.innerHTML = `<a href="${result.data.downloadUrl}" target="_blank" class="text-green-400 hover:underline">Last ned CSV for utskriftsjobb (${result.data.count} produkter)</a>`;
                        }
                    } else {
                         startPrintJobButton.textContent = 'Start New Print Job';
                    }
                })
                .catch(error => {
                    console.error('Error calling startLabelProductionJob:', error);
                    alert(`An error occurred: ${error.message}`);
                    startPrintJobButton.textContent = 'Start New Print Job';
                    startPrintJobButton.disabled = false;
                });
        });
    }

    const confirmCompletionButton = document.getElementById('confirm-completion-button');
    if (confirmCompletionButton) {
        confirmCompletionButton.addEventListener('click', () => {
            if(confirm('Er du sikker på at alle etiketter i jobben er skrevet ut og festet?')) {
                confirmCompletionButton.textContent = 'Confirming...';
                confirmCompletionButton.disabled = true;

                const confirmJob = httpsCallable(functions, 'confirmLabelProductionJob');
                confirmJob()
                    .then(result => {
                        console.log('Job confirmed!', result.data.status);
                    })
                    .catch(error => {
                         console.error('Error calling confirmLabelProductionJob:', error);
                         alert(`An error occurred: ${error.message}`);
                         confirmCompletionButton.textContent = 'Bekreft fullført';
                         confirmCompletionButton.disabled = false;
                    });
            }
        });
    }

});
