const admin = require('firebase-admin');

// Initialiserer med standard app-autentisering
admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    databaseURL: 'https://skifter-dpp-pilot.firebaseio.com' 
});

const db = admin.firestore();

async function updateStory() {
    const storyRef = db.collection('user_stories').doc('ERjC7NAr3aL8hsnIf1Lm'); // KORRIGERT ID

    try {
        await storyRef.update({
            Estimert_Verdi: 8,
            Innsats: 5,
            Risiko: 3,
            strategicGoals: ["g1", "g4"]
        });
        console.log('Dokumentet \'Kunde skanner QR-kode for digital innsikt\' ble oppdatert!');
    } catch (error) {
        console.error('Feil ved oppdatering av dokument:', error);
    }
}

updateStory();
