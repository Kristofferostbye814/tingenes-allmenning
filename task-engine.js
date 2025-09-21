import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, doc, collection, getDocs, where, query } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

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

// --- HOVEDFUNKSJON ---
async function runEngine() {
    console.log("Styringsmotor starter...");
    window.goalsDataForContext = [];
    try {
        const [goalsData, waitingStories, systemStatus] = await Promise.all([
            fetchData(doc(db, "dashboard_data", "strategic_goals")),
            fetchCollectionByStatus("user_stories", "Venter"),
            fetchData(doc(db, "dashboard_data", "system_status"))
        ]);

        if (!goalsData || !goalsData.goals) {
            renderError("Kritisk feil: Kunne ikke hente strategiske mål.");
            return;
        }
         if (!systemStatus) {
            renderError("Kritisk feil: Kunne ikke hente system_status.");
            return;
        }
        window.goalsDataForContext = goalsData.goals;

        const goalsWithGapScores = calculateGapScores(goalsData.goals);
        const storiesWithRelevance = calculateRelevanceScores(waitingStories, goalsWithGapScores);
        const prioritizedTasks = calculatePriorityScores(storiesWithRelevance, systemStatus);

        renderTasks(prioritizedTasks);
        console.log("Analyse fullført og vist i UI.");

    } catch (error) {
        console.error("En feil oppstod under kjøring av Styringsmotoren:", error);
        renderError("En feil oppstod under analysen. Sjekk konsollen for detaljer.");
    }
}

// --- ALGORITMEFUNKSJONER ---

function calculateGapScores(goals) {
    return goals.map(goal => ({ ...goal, gapScore: (1.0 - (goal.completion_rate || 0)) * (goal.strategic_weight || 0) }));
}

function calculateRelevanceScores(stories, goalsWithScores) {
    const goalScoresMap = new Map(goalsWithScores.map(goal => [goal.id, goal.gapScore]));
    return stories.map(story => {
        let highestGapScore = 0;
        let primaryGoalId = story.strategicGoals && story.strategicGoals.length > 0 ? story.strategicGoals[0] : null;
        if (primaryGoalId) {
            const relevantScores = story.strategicGoals.map(goalId => goalScoresMap.get(goalId) || 0);
            highestGapScore = Math.max(0, ...relevantScores);
        }
        return { ...story, relevanceScore: (story.Estimert_Verdi || 0) * highestGapScore, primaryGoalId };
    });
}

function calculatePriorityScores(stories, systemStatus) {
    return stories.map(story => {
        const userBusinessValue = story.relevanceScore || 0;
        let complianceValue = 0;
        if (story.dpp_impact_score && story.dpp_target_category && systemStatus.dpp_deadlines) {
            const deadlineStr = systemStatus.dpp_deadlines[story.dpp_target_category];
            if (deadlineStr) {
                const deadline = new Date(deadlineStr);
                const daysRemaining = Math.max(0, (deadline - new Date()) / 86400000);
                const urgencyWindowDays = 730;
                const maxUrgencyMultiplier = 15;
                let urgencyFactor = 1.0;
                if (daysRemaining < urgencyWindowDays) {
                    const exponent = (urgencyWindowDays - daysRemaining) / urgencyWindowDays;
                    urgencyFactor = Math.pow(maxUrgencyMultiplier, exponent);
                }
                complianceValue = (story.dpp_impact_score || 0) * urgencyFactor;
            }
        }
        const priorityScore = (userBusinessValue + complianceValue) / (story.Innsats || 1);
        return { ...story, priorityScore, userBusinessValue, complianceValue };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
}

// --- DATAHENTING ---

async function fetchData(docRef) {
    const docSnap = await getDocs(docRef);
    return docSnap.exists() ? docSnap.data() : null;
}

async function fetchCollectionByStatus(collectionName, status) {
    const q = query(collection(db, collectionName), where("status", "==", status));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

// --- RENDERING ---

function renderTasks(tasks) {
    const container = document.getElementById('task-list-container');
    const goals = window.goalsDataForContext;
    container.innerHTML = '';

    if (tasks.length === 0) {
        container.innerHTML = `<div class="card p-6 text-center text-gray-400">Ingen ventende oppgaver funnet for analyse.</div>`;
        return;
    }

    tasks.forEach(task => {
        const goalName = goals.find(g => g.id === task.primaryGoalId)?.title || 'N/A';
        const dppInfo = task.dpp_impact_score ? `DPP Impact: ${task.dpp_impact_score} (${task.dpp_target_category})` : '';

        const card = document.createElement('div');
        card.className = 'card p-4';
        card.innerHTML = `
            <div class="flex justify-between items-start">
                <h3 class="text-xl font-bold text-white pr-4">${task.title}</h3>
                <div class="text-right flex-shrink-0">
                    <p class="text-xs text-gray-400">Prioritet</p>
                    <p class="text-2xl font-bold highlight-yellow">${task.priorityScore.toFixed(2)}</p>
                </div>
            </div>
            <div class="mt-2">
                <p class="text-sm text-gray-400">Bidrar til: <span class="font-semibold text-gray-300">${goalName}</span></p>
                <p class="text-sm text-cyan-400 font-semibold">${dppInfo}</p>
            </div>
            <div class="mt-4 pt-4 border-t border-gray-700 grid grid-cols-4 gap-4 text-center">
                 <div><p class="text-xs text-gray-400">Forretningsverdi</p><p class="text-lg font-semibold text-white">${(task.userBusinessValue || 0).toFixed(2)}</p></div>
                 <div><p class="text-xs text-gray-400">Compliance</p><p class="text-lg font-semibold text-white">${(task.complianceValue || 0).toFixed(2)}</p></div>
                 <div><p class="text-xs text-gray-400">Risiko</p><p class="text-lg font-semibold text-white">${task.Risiko || 0}</p></div>
                 <div><p class="text-xs text-gray-400">Innsats</p><p class="text-lg font-semibold text-white">${task.Innsats || 0}</p></div>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderError(message) {
    const container = document.getElementById('task-list-container');
    container.innerHTML = `<div class="card p-6 text-center text-red-400">${message}</div>`;
}

// --- KJØR MOTOREN ---
document.addEventListener('DOMContentLoaded', runEngine);
