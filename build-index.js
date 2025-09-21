const fs = require('fs').promises;
const path = require('path');
const admin = require('firebase-admin');

// --- Firebase Admin Initialization ---
// This script assumes you have the service account key configured via
// the GOOGLE_APPLICATION_CREDENTIALS environment variable.
let db;
try {
    if (admin.apps.length === 0) {
        admin.initializeApp();
    }
    db = admin.firestore();
    console.log('Firebase Admin SDK initialized successfully.');
} catch (error) {
    console.error('Firebase Admin SDK initialization failed.', error);
    process.exit(1); // Exit if we can't connect to the database
}

// --- Main Build Function ---
async function buildIndex() {
    console.log('Starting to build search index from Firestore...');
    const documents = [];

    // Fetch all documents from the 'knowledge_documents' collection
    try {
        const snapshot = await db.collection('knowledge_documents').get();
        if (snapshot.empty) {
            console.log('No documents found in Firestore collection \'knowledge_documents\'.');
        } else {
            snapshot.forEach(doc => {
                const data = doc.data();
                // We only index title and description, not the full content of PDFs yet.
                documents.push({
                    id: data.id || doc.id, // Use our generated UUID, fall back to doc.id
                    title: data.title,
                    description: data.description, // Index the description for better search
                    category: data.category,
                    fileUrl: data.fileUrl,
                    source: 'firestore'
                });
            });
            console.log(`Fetched ${snapshot.size} documents from Firestore.`);
        }
    } catch (error) {
        console.error('Error fetching documents from Firestore:', error);
    }

    // Write the combined index to a public file
    // This file will be loaded by the frontend to power the Lunr.js search
    const indexData = {
        documents: documents
    };

    const outputPath = path.join('public', 'search-index.json');
    try {
        await fs.writeFile(outputPath, JSON.stringify(indexData, null, 2));
        console.log(`Successfully built search index at ${outputPath}. Total documents: ${documents.length}`);
    } catch (error) {
        console.error(`Error writing index file to ${outputPath}:`, error);
    }
}

buildIndex();
