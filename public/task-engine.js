document.addEventListener('DOMContentLoaded', function() {
    // --- FIREBASE KONFIGURASJON ---
    const firebaseConfig = {
        apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
        authDomain: "skifter-dpp-pilot.firebaseapp.com",
        projectId: "skifter-dpp-pilot",
        storageBucket: "skifter-dpp-pilot.appspot.com",
        messagingSenderId: "981751931588",
        appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
    };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    
    // --- KJØR HOVEDLOGIKK ---
    async function runEngine() {
        try {
            const [goalsData, allTasks] = await Promise.all([
                fetchData(db, "dashboard_data", "strategic_goals"),
                fetchCollection(db, "user_stories")
            ]);
            
            if (!goalsData || !goalsData.goals) {
                renderError("Kritisk feil: Kunne ikke hente strategiske mål.");
                return;
            }

            const prioritizedTasks = calculatePrioritizedTasks(allTasks, goalsData.goals);
            renderTasks(prioritizedTasks);

        } catch (error) {
            console.error("En feil oppstod i Styringsmotoren:", error);
            renderError("En feil oppstod. Sjekk konsollen for detaljer.");
        }
    }

    // --- NY, OPPGRADERT PRIORITERINGSFUNKSJON ---
    function calculatePrioritizedTasks(tasks, goals) {
        
        // --- NY FUNKSJON: Beregner Time Decay Factor ---
        function calculateTimeDecayFactor(dueDate) {
            if (!dueDate) return 1; // Standardverdi hvis ingen tidsfrist
            
            const today = new Date();
            const deadline = new Date(dueDate);
            const daysUntilDeadline = (deadline - today) / (1000 * 60 * 60 * 24);

            // Sigmoid-funksjon sentrert rundt 14 dager før forfall
            const timeDecay = 1 / (1 + Math.exp(-0.1 * (14 - daysUntilDeadline)));
            
            // Sørger for at faktoren øker betydelig etter forfall
            return timeDecay > 1 ? timeDecay * 1.5 : timeDecay; 
        }

        return tasks.map(task => {
            // --- STEG 1: Hent compliance-data ---
            const complianceImpact = task.complianceImpact || 0; // 0-100
            const dueDate = task.dueDate; // f.eks. "2025-12-31"

            // --- STEG 2 & 3: Beregn ComplianceValue ---
            const timeDecayFactor = calculateTimeDecayFactor(dueDate);
            // Kvadrering av impact for eksponentiell vekting
            const complianceValue = Math.pow(complianceImpact, 2) * timeDecayFactor;

            // Gir en basisverdi på 1 for oppgaver uten compliance-impact
            const finalComplianceValue = complianceValue > 0 ? complianceValue : 1;

            // --- STEG 4: Beregn Cost of Delay (som før) ---
            const userBusinessValue = task.userBusinessValue || 0;
            const timeCriticality = task.timeCriticality || 0;
            const riskReduction = task.riskReductionOpportunityEnablement || 0;
            const costOfDelay = userBusinessValue + timeCriticality + riskReduction;
            
            // --- STEG 5: Oppdater Endelig Score ---
            const jobSize = task.jobSize || 1; // Unngå divisjon med null
            
            // Multipliserer CoD med den nye ComplianceValue
            const totalScore = (costOfDelay * finalComplianceValue) / jobSize;

            return {
                ...task,
                finalScore: parseFloat(totalScore.toFixed(2)),
                metrics: { // For transparens i UI
                    costOfDelay: costOfDelay,
                    complianceValue: parseFloat(finalComplianceValue.toFixed(2)),
                    timeDecayFactor: parseFloat(timeDecayFactor.toFixed(2))
                }
            };
        })
        .sort((a, b) => b.finalScore - a.finalScore); // Sorterer som før
    }
    
    // --- HJELPEFUNKSJONER ---
    async function fetchData(db, collectionName, docName) {
        const docRef = db.collection(collectionName).doc(docName);
        const docSnap = await docRef.get();
        return docSnap.exists ? docSnap.data() : null;
    }

    async function fetchCollection(db, collectionName) {
        const collectionRef = db.collection(collectionName);
        const querySnapshot = await collectionRef.get();
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    // --- RENDERINGSFUNKSJONER ---
    function renderTasks(tasks) {
        const container = document.getElementById('task-list-container');
        container.innerHTML = '';
        if (tasks.length === 0) {
            container.innerHTML = `<div class="card p-6 text-center text-gray-400">Ingen oppgaver funnet.</div>`;
            return;
        }

        tasks.forEach(task => {
            const card = document.createElement('div');
            card.className = 'card p-4'; 
            
            let complianceBadge = '';
            if (task.complianceImpact && task.complianceImpact > 0) {
                complianceBadge = `<span class="ml-2 text-xs font-semibold bg-blue-600 text-white px-2 py-1 rounded-full">DPP Impact: ${task.complianceImpact}</span>`;
            }
             if (task.dueDate) {
                const deadline = new Date(task.dueDate);
                const daysLeft = Math.round(((deadline - new Date()) / (1000 * 60 * 60 * 24)));
                const urgencyColor = daysLeft < 14 ? 'text-red-400' : 'text-gray-400';
                complianceBadge += `<span class="ml-2 text-xs font-semibold ${urgencyColor}">Frist: ${deadline.toLocaleDateString('no-NO')}</span>`;
            }


            card.innerHTML = `
                <div class="flex justify-between items-start">
                    <h3 class="text-xl font-bold text-white pr-4">${task.title}${complianceBadge}</h3>
                    <div class="text-right flex-shrink-0">
                        <p class="text-xs text-gray-400">Prioritet</p>
                        <p class="text-2xl font-bold text-amber-400">${task.finalScore}</p>
                    </div>
                </div>
                <p class="text-sm text-gray-400 mt-1">${task.description || 'Ingen beskrivelse.'}</p>
                <div class="mt-4 pt-4 border-t border-gray-700 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    <div>
                        <p class="text-xs text-gray-400">Cost of Delay</p>
                        <p class="text-lg font-semibold text-white">${task.metrics.costOfDelay}</p>
                    </div>
                     <div>
                        <p class="text-xs text-gray-400">Job Size</p>
                        <p class="text-lg font-semibold text-white">${task.jobSize || 1}</p>
                    </div>
                    <div>
                        <p class="text-xs text-gray-400">Compliance Value</p>
                        <p class="text-lg font-semibold text-white">${task.metrics.complianceValue}</p>
                    </div>
                    <div>
                        <p class="text-xs text-gray-400">Time Decay</p>
                        <p class="text-lg font-semibold text-white">${task.metrics.timeDecayFactor}</p>
                    </div>
                </div>
            `;
            container.appendChild(card);
        });
    }
    
    function renderError(message) {
        const container = document.getElementById('task-list-container');
        container.innerHTML = `<div class="card p-6 text-center text-red-400">${message}</div>`;
    }

    // --- INITIALISER MOTOREN ---
    runEngine();
});
