const admin = require('firebase-admin');

// VIKTIG: Denne filen må du laste ned fra ditt Firebase-prosjekt
const serviceAccount = require('./serviceAccountKey.json'); 

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// --- KORREKT STARTDATA ---

const strategicGoals = [
    { id: 'g1', name: 'Etablere en fungerende pilot (Relivery & Sirkula)', weight: 0.5, completion: 0.85 },
    { id: 'g2', name: 'Sikre en robust ikke-ekstraktiv forretningsmodell', weight: 0.3, completion: 0.50 },
    { id: 'g3', name: 'Bygge et aktivt fellesskap av uavhengige reparatører', weight: 0.2, completion: 0.20 }
];

const userStories = [
    { title: 'Kunde skanner QR-kode for digital innsikt', status: 'Venter', priority: 1, module_id: 'public_dpp', estimert_verdi: 13, Innsats: 5, Risiko: 3, strategiske_maal_ids: ['g1', 'g3'] },
    { title: 'Kunde starter leieavtale med Vipps', status: 'Venter', priority: 1, module_id: 'customer_portal', estimert_verdi: 8, Innsats: 8, Risiko: 5, strategiske_maal_ids: ['g1'] },
    { title: 'Tekniker onboarder et nytt gjenbruksprodukt', status: 'Pending', priority: 1, module_id: 'onboarding', estimert_verdi: 5, Innsats: 3, Risiko: 2, strategiske_maal_ids: ['g3'] }
];

async function seedDatabase() {
    console.log("Starter seeding av database...");
    try {
        // Opprett strategic_goals dokumentet
        await db.collection('dashboard_data').doc('strategic_goals').set({ goals: strategicGoals });
        console.log("✅ Dokumentet 'dashboard_data/strategic_goals' ble opprettet.");

        // Opprett user_stories
        const storiesCollection = db.collection('user_stories');
        for (const story of userStories) {
            await storiesCollection.add(story);
        }
        console.log(`✅ ${userStories.length} dokumenter ble opprettet i 'user_stories'.`);
        
        console.log("Database seeding fullført!");

    } catch (error) {
        console.error("❌ Feil under seeding:", error);
    }
}

seedDatabase();