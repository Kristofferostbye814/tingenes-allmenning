const functions = require("firebase-functions");
const admin = require("firebase-admin");
const pdf = require("pdf-parse");

admin.initializeApp();

const KNOWLEDGE_BUCKET = 'knowledge-documents';

exports.processKnowledgeDocument = functions.storage
  .bucket(KNOWLEDGE_BUCKET)
  .object()
  .onFinalize(async (object) => {
    const fileBucket = object.bucket;
    const filePath = object.name;
    const contentType = object.contentType;

    if (filePath.includes('gemini_knowledge_bundle.txt') || filePath.includes('debug_log.txt')) {
        console.log(`Avbryter prosessering av systemfiler.`);
        return null;
    }

    const bucket = admin.storage().bucket(fileBucket);
    const file = bucket.file(filePath);

    try {
        // Skriv en debug-logg for å verifisere skrivetilgang
        const debugFile = bucket.file("debug_log.txt");
        await debugFile.save(`Log entry: processKnowledgeDocument started for ${filePath} at ${new Date().toISOString()}`);
        console.log("Successfully wrote debug_log.txt to verify write access.");

        const fileBuffer = (await file.download())[0];
        let extractedText = "";

        if (contentType === "application/pdf") {
            const data = await pdf(fileBuffer);
            extractedText = data.text;
        } else if (contentType.startsWith("text/")) {
            extractedText = fileBuffer.toString("utf-8");
        }

        const [url] = await file.getSignedUrl({ action: "read", expires: "03-09-2491" });
        const fileName = filePath.split("/").pop();

        await admin.firestore().collection("knowledge_documents").add({
            tittel: fileName,
            storageUrl: url,
            extractedText: extractedText,
            contentType: contentType,
            opprettet: admin.firestore.FieldValue.serverTimestamp(),
        });

        console.log(`Vellykket prosessering av ${fileName}.`);
        return regenerateKnowledgeBundle();

    } catch (error) {
        console.error(`Feil under prosessering av ${filePath}:`, error);
        // Skriv feilmelding til en egen loggfil for enklere debugging
        const errorFile = bucket.file("error_log.txt");
        await errorFile.save(`Error processing ${filePath}:\n${error.stack}`);
        return null;
    }
  });

async function regenerateKnowledgeBundle() {
    console.log("Starter regenerering av kunnskapsbunten...");
    try {
        const snapshot = await admin.firestore().collection("knowledge_documents").get();
        let combinedText = "";
        snapshot.forEach((doc) => {
            const data = doc.data();
            if(data.extractedText) {
                combinedText += `\n\n--- START: ${data.tittel} ---\n${data.extractedText}\n--- END: ${data.tittel} ---\n`;
            }
        });

        const bucket = admin.storage().bucket(KNOWLEDGE_BUCKET);
        const file = bucket.file("gemini_knowledge_bundle.txt");
        await file.save(combinedText, { contentType: "text/plain" });

        console.log("SUCCESS: gemini_knowledge_bundle.txt er blitt regenerert.");
        return { success: true };

    } catch (error) {
        console.error("ERROR: Kunne ikke regenerere kunnskapsbunten:", error);
        // Også her kan vi logge feilen til storage
        const bucket = admin.storage().bucket(KNOWLEDGE_BUCKET);
        const errorFile = bucket.file("bundle_error_log.txt");
        await errorFile.save(`Error in regenerateKnowledgeBundle:\n${error.stack}`);
        return { success: false, error: error.message };
    }
}

exports.regenerateBundle = functions.https.onCall(async (data, context) => {
    console.log("Manuell regenerering påkalt.");
    return await regenerateKnowledgeBundle();
});
