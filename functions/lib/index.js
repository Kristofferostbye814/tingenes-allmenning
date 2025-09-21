"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeSyncEngine = exports.runDailyDppChecks = exports.engineGenerateTaskContext = exports.engineGenerateTasksNow = exports.corsTest = void 0;
const functions = require("firebase-functions/v2");
const cors = require("cors");
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");
const corsHandler = cors({ origin: true });
// TESTFUNKSJON FOR Å VERIFISERE INFRASTRUKTUR
exports.corsTest = functions.https.onRequest({ region: "europe-west1" }, (request, response) => {
    corsHandler(request, response, () => {
        functions.logger.info("corsTest funksjonen ble kalt!");
        response.json({
            success: true,
            message: "onRequest-broen er stabil og fungerer!",
        });
    });
});
admin.initializeApp();
const db = admin.firestore();
/**
 * Kjernelogikken for selvanalysen.
 * Finner neste logiske oppgave basert på prosjektstatus.
 */
async function runAnalysisEngine() {
    logger.info("Starter selvanalyse av prosjektstatus...");
    const modulesSnap = await db.collection("modules").get();
    const moduleStatusMap = new Map(modulesSnap.docs.map((doc) => [doc.id, doc.data().status]));
    const activeOrPendingModules = Array.from(moduleStatusMap.entries())
        .filter(([, status]) => status === "in_progress" || status === "pending")
        .map(([id]) => id);
    if (activeOrPendingModules.length === 0) {
        const msg = "Alle moduler er fullført. Ingen nye oppgaver å generere.";
        logger.info(msg);
        return { message: msg, taskCreated: false };
    }
    logger.info("Aktive/ventende moduler funnet:", activeOrPendingModules);
    const storiesSnap = await db.collection("user_stories")
        .where("status", "==", "pending")
        .orderBy("priority", "asc")
        .get();
    const tasksSnap = await db.collection("tasks")
        .where("status", "==", "todo")
        .get();
    const existingTodoStoryIds = new Set(tasksSnap.docs.map((doc) => doc.data().parentUserStoryId));
    for (const storyDoc of storiesSnap.docs) {
        const story = storyDoc.data();
        const storyId = storyDoc.id;
        if (activeOrPendingModules.includes(story.module_id) &&
            !existingTodoStoryIds.has(storyId)) {
            const newTask = {
                title: `Implementer brukerhistorie: \"${story.title}\"`,
                description: "Autogenerert oppgave for å løse brukerhistorie: " +
                    `${story.description}`,
                reason: `Brukerhistorie '${story.title}' er neste prioritet i en ` +
                    `aktiv modul ('${story.module_id}').`,
                status: "todo",
                priority_score: 100 + (story.priority || 3) * 10,
                parentUserStoryId: storyId,
                generated_at: admin.firestore.FieldValue.serverTimestamp(),
            };
            const taskRef = await db.collection("tasks").add(newTask);
            const message = `Analyse fullført: Ny oppgave \"${newTask.title}\" ` +
                `(ID: ${taskRef.id}) ble generert.`;
            logger.info(message);
            return { message: message, taskCreated: true, newTaskId: taskRef.id };
        }
    }
    const endMsg = "Analyse fullført. Ingen brukerhistorier trenger nye oppgaver.";
    logger.info(endMsg);
    return { message: endMsg, taskCreated: false };
}
// --- CLOUD FUNKSJONER ---
/**
 * Kallbar funksjon for å manuelt trigge analyse-motoren.
 */
exports.engineGenerateTasksNow = (0, https_1.onCall)({ region: "europe-west1" }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "Funksjonen kan bare kalles av innloggede brukere.");
    }
    try {
        return await runAnalysisEngine();
    }
    catch (error) {
        logger.error("Feil i engineGenerateTasksNow:", error);
        throw new https_1.HttpsError("internal", "En intern feil forhindret analysen fra å fullføre.");
    }
});
/**
 * Kallbar funksjon som genererer en kontekstuell prompt for en gitt oppgave.
 */
exports.engineGenerateTaskContext = (0, https_1.onCall)({ region: "europe-west1" }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "Funksjonen kan bare kalles av innloggede brukere.");
    }
    const { taskId } = request.data;
    if (!taskId) {
        throw new https_1.HttpsError("invalid-argument", "Funksjonen må kalles med en `taskId`.");
    }
    try {
        const taskDoc = await db.collection("tasks").doc(taskId).get();
        if (!taskDoc.exists) {
            throw new https_1.HttpsError("not-found", `Oppgave med ID ${taskId} ikke funnet.`);
        }
        const taskData = taskDoc.data();
        if (!taskData) {
            throw new https_1.HttpsError("internal", "Oppgavedata er tom.");
        }
        const storyDoc = await db.collection("user_stories")
            .doc(taskData.parentUserStoryId).get();
        if (!storyDoc.exists) {
            throw new https_1.HttpsError("not-found", `Tilhørende brukerhistorie med ID ${taskData.parentUserStoryId} ikke funnet.`);
        }
        const storyData = storyDoc.data();
        if (!storyData) {
            throw new https_1.HttpsError("internal", "Brukerhistoriedata er tom.");
        }
        const modulesSnap = await db.collection("modules").get();
        const moduleStatuses = modulesSnap.docs.map((doc) => {
            const d = doc.data();
            return `- ${d.name || doc.id}: ${d.status}`;
        }).join("\n");
        const prompt = `
## **Kontekstuell Briefing for Utviklingsoppgave**

**Mål:** Jeg trenger hjelp til å starte arbeidet på følgende tekniske oppgave. Målet er å skrive koden som løser oppgaven, basert på all den tilgjengelige konteksten.

### 1. Brukerhistorien som skal løses
*Dette er den funksjonelle brukerhistorien som denne tekniske oppgaven er en del av.*

- **Tittel:** ${storyData.title}
- **Beskrivelse:** ${storyData.description}
- **Modul:** ${storyData.module_id}
- **Status:** ${storyData.status}

### 2. Den Konkrete Tekniske Oppgaven
*Dette er den spesifikke, tekniske implementasjonen som skal utføres nå.*

- **Tittel:** ${taskData.title}
- **Begrunnelse/Beskrivelse:** ${taskData.reason || taskData.description}
- **Nåværende Status:** ${taskData.status}

### 3. Overordnet Modulstatus
*Dette er en oversikt over status for alle moduler i prosjektet akkurat nå. Bruk dette til å forstå hvordan denne oppgaven passer inn i helheten.*
${moduleStatuses}

### 4. Din Oppgave som AI-assistent
Basert på all konteksten ovenfor, vennligst generer det første, konkrete utkastet til kode som løser den tekniske oppgaven. Inkluder nødvendige endringer i relevante filer (f.eks. HTML, CSS, JavaScript) og forklar kort tankegangen bak løsningen.
`;
        return { prompt: prompt };
    }
    catch (error) {
        logger.error(`Feil under generering av kontekst for oppgave ${taskId}:`, error);
        if (error instanceof https_1.HttpsError) {
            throw error;
        }
        else {
            throw new https_1.HttpsError("internal", "En intern feil oppstod under henting av oppgavekontekst.");
        }
    }
});
// --- GRC & DPP AUTOMATION FUNCTIONS ---
/**
 * Scheduled function that runs daily to perform GRC checks on DPP data.
 */
exports.runDailyDppChecks = (0, scheduler_1.onSchedule)({ schedule: "every 24 hours", region: "europe-west1" }, async (event) => {
    logger.info('Starting daily DPP GRC checks...');
    const productsSnapshot = await db.collection('products_dpp').get();
    let uidStandardCheckFailed = false;
    let dataFormatCheckFailed = false;
    let failingProductsCount = 0;
    // Simulated ISO/IEC 15459-like standard: Must start with a known prefix,
    // be between 12 and 30 alphanumeric characters.
    // Example: "PAS-ELUX-DISH-XYZ123456"
    const uidRegex = /^(PAS|BAT|TEX)-[A-Z0-9-]{10,28}$/;
    for (const doc of productsSnapshot.docs) {
        const product = doc.data();
        let productHasFailed = false;
        // 1. DPP_UID_Standard_Check
        if (!product.product_uid || !uidRegex.test(product.product_uid)) {
            uidStandardCheckFailed = true;
            productHasFailed = true;
            logger.warn(`Product ${doc.id} failed UID standard check. UID: ${product.product_uid}`);
        }
        // 2. DPP_Dataformat_Check
        const hasMaterials = product.materials && product.materials.composition && product.materials.composition.length > 0;
        const hasRepairManual = product.circularity && product.circularity.repair_manual_url;
        if (!hasMaterials || !hasRepairManual) {
            dataFormatCheckFailed = true;
            if (!productHasFailed) { // Only count the product once
                productHasFailed = true;
            }
            logger.warn(`Product ${doc.id} failed data format check. Materials: ${hasMaterials}, Repair Manual: ${hasRepairManual}`);
        }
        if (productHasFailed) {
            failingProductsCount++;
        }
    }
    const grcStatus = {
        last_run: admin.firestore.FieldValue.serverTimestamp(),
        uid_standard_check: uidStandardCheckFailed ? 'FAILED' : 'VERIFIED',
        data_format_check: dataFormatCheckFailed ? 'FAILED' : 'VERIFIED',
        failing_products_count: failingProductsCount,
    };
    try {
        await db.doc('dashboard_data/system_status').set({ dpp_grc_status: grcStatus }, { merge: true });
        logger.info('Successfully wrote GRC status to system_status document.', grcStatus);
    }
    catch (error) {
        logger.error('Error writing GRC status to Firestore:', error);
    }
});
// --- KNOWLEDGE BASE SYNC ENGINE ---
exports.executeSyncEngine = (0, https_1.onCall)({ region: "europe-west1" }, (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError("unauthenticated", "Funksjonen krever autentisering.");
    }
    logger.log("Minimal executeSyncEngine ble kalt av bruker:", request.auth.uid);
    return { success: true, message: "Minimal funksjon svarte korrekt." };
});
//# sourceMappingURL=index.js.map