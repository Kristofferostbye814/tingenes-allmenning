
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// IMPORTANT: Replace with your actual service account key file
const serviceAccount = require('./firebase-adminsdk.json');

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

async function createLabelJob() {
  try {
    const productsToLabel = [
      "RrWDVYIM9l4GWy14d2dz",
      "jVrcidKw8mG7RNxoRYGT",
      "ncfWegnYUdL6wqOyuBZj",
      "w8hYfWd2wwocEl8CyCar"
    ];

    const jobRef = await db.collection('label_production_jobs').add({
      productIds: productsToLabel,
      status: 'IN_PROGRESS',
      createdAt: new Date()
    });

    console.log(`Jobb opprettet med ID: ${jobRef.id}`);
  } catch (error) {
    console.error("Error creating job:", error);
    process.exit(1);
  }
}

createLabelJob();
