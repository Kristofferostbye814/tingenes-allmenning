
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json'); // Du må laste ned denne fra Firebase Console

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function setupTestUser() {
  const userUid = 'pK1qriUA7rSmm90kSiBcntXJ3oA2'; // UID for kristofferostbye@gmail.com
  const userRef = db.collection('users').doc(userUid);

  try {
    await userRef.set({
      roles: {
        repairer: true,
        regulator: true
      }
    });
    console.log(`Successfully created or updated user ${userUid} with roles.`);
  } catch (error) {
    console.error('Error setting up test user:', error);
  }
}

setupTestUser();
