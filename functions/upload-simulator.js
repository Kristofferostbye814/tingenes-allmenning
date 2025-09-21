const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

const BUCKET_NAME = 'skifter-dpp-pilot-us-central1';

try {
    admin.initializeApp({
        storageBucket: BUCKET_NAME
    });
} catch (e) {
    if (e.code !== 'app/duplicate-app') {
        throw e;
    }
}

const bucket = admin.storage().bucket();
const filePath = path.join(__dirname, 'test.pdf');
const destination = 'knowledge_documents/test.pdf';

async function uploadFile() {
    try {
        console.log(`Attempting to upload "${filePath}" to "${destination}" in bucket "${BUCKET_NAME}"...`);

        await bucket.upload(filePath, {
            destination: destination,
            metadata: {
                contentType: 'application/pdf',
            },
        });

        console.log(`\n✅ Success! "${filePath}" uploaded to "${destination}".`);
        console.log('This should have triggered the "processKnowledgeIngest" Cloud Function.');
        console.log('Proceed with verifying the Firestore document.');

    } catch (error) {
        console.error('\n❌ Error during upload:', error.message);
        process.exit(1);
    }
}

uploadFile();
