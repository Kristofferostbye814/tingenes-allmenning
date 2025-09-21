
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
try {
  const serviceAccount = require('./serviceAccountKey.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
} catch (error) {
  if (error.code !== 'app/duplicate-app') {
    console.error('Firebase initialization error:', error);
    process.exit(1);
  }
}

const db = admin.firestore();

async function updateUserStory() {
  const storyRef = db.collection('user_stories').doc('aFqGpec6ePu1mJpM7sV6');

  try {
    console.log('Updating user story aFqGpec6ePu1mJpM7sV6...');
    await storyRef.update({
      dpp_impact_score: 95,
      dpp_target_category: "textiles"
    });
    console.log('Successfully updated user story with DPP impact fields.');
    process.exit(0);
  } catch (error) {
    console.error('Error updating user story:', error);
    process.exit(1);
  }
}

updateUserStory();
