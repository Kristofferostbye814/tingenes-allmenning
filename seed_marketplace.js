const admin = require('firebase-admin');

// VIKTIG: Denne filen må du laste ned fra ditt Firebase-prosjekt
// og plassere i rotmappen.
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
constFieldValue = admin.firestore.FieldValue;

// --- TESTDATA FOR MARKEDSPLASSEN ---

// OBS! ERSTATT DISSE MED EKTE BRUKER-ID-er FRA DIN FIREBASE AUTHENTICATION
const BRUKER_1_UID = '<ERSTATT MED EKTE BRUKER-UID 1>'; // F.eks. en bruker med rollen 'Produsent'
const BRUKER_2_UID = '<ERSTATT MED EKTE BRUKER-UID 2>'; // F.eks. en annen bruker

// 1. Definer produktpassene som skal opprettes
const productsToCreate = [
    {
        id: "ELEC-LAP-2023-001",
        ownerId: BRUKER_1_UID,
        category: "Elektronikk",
        manufacturer: "LaptopProdusenten AS",
        carbonFootprint: 150.5,
        repairScore: 7.5,
        createdAt: FieldValue.serverTimestamp(),
        isListed: false // Starter som 'false'
    },
    {
        id: "FURN-CHA-2022-002",
        ownerId: BRUKER_2_UID,
        category: "Møbler",
        manufacturer: "Stolfabrikken",
        carbonFootprint: 25.2,
        repairScore: 9.0,
        createdAt: FieldValue.serverTimestamp(),
        isListed: false
    }
];

// 2. Definer annonsene som skal opprettes for produktene ovenfor
const listingsToCreate = [
    {
        dppId: "ELEC-LAP-2023-001",
        ownerId: BRUKER_1_UID,
        status: "available",
        price: {
            amount: 2500,
            currency: "NOK"
        },
        description: "Lett brukt bærbar PC. God stand, men med noen få riper på lokket. Batterikapasitet er på 85%. Perfekt for en student.",
        createdTimestamp: FieldValue.serverTimestamp(),
        productInfo: { // Denormalisert data for raskere listevisning
            category: "Elektronikk",
            manufacturer: "LaptopProdusenten AS",
            repairScore: 7.5
        }
    },
        {
        dppId: "FURN-CHA-2022-002",
        ownerId: BRUKER_2_UID,
        status: "available",
        price: {
            amount: 450,
            currency: "NOK"
        },
        description: "Solid og komfortabel kontorstol. Ingen synlig slitasje. Selges grunnet overgang til ny modell.",
        createdTimestamp: FieldValue.serverTimestamp(),
        productInfo: {
            category: "Møbler",
            manufacturer: "Stolfabrikken",
            repairScore: 9.0
        }
    }
];

async function seedMarketplace() {
    console.log("Starter seeding av markedsplass...");
    const batch = db.batch();

    try {
        // Steg 1: Opprett de nye produktpass-dokumentene
        productsToCreate.forEach(prod => {
            const docRef = db.collection('products_dpp_registry').doc(prod.id);
            batch.set(docRef, prod);
        });
        console.log(`✅ ${productsToCreate.length} produktpass klargjort for opprettelse.`);

        // Steg 2: Opprett de nye annonse-dokumentene
        listingsToCreate.forEach(listing => {
            const docRef = db.collection('marketplace_listings').doc(); // Auto-generer ID
            batch.set(docRef, listing);
        });
        console.log(`✅ ${listingsToCreate.length} markedsplass-annonser klargjort for opprettelse.`);

        // Steg 3: Oppdater de nye produktpassene for å markere dem som listet
        listingsToCreate.forEach(listing => {
            const docRef = db.collection('products_dpp_registry').doc(listing.dppId);
            batch.update(docRef, { isListed: true });
        });
        console.log(`✅ ${listingsToCreate.length} produktpass klargjort for oppdatering (isListed: true).`);

        // Utfør alle operasjonene
        await batch.commit();
        console.log("\n🚀 Seeding av markedsplass fullført! Databasen er klar.");

    } catch (error) {
        if (error.message.includes('<ERSTATT MED EKTE BRUKER-UID>')) {
             console.error("\n❌ Avbrutt: Du må erstatte placeholder-verdiene for 'ownerId' i seed_marketplace.js.");
             console.error("-> Åpne filen og erstatt '<ERSTATT MED EKTE BRUKER-UID 1>' og '<ERSTATT MED EKTE BRUKER-UID 2>' med faktiske bruker-IDer fra Firebase Authentication.");
        } else {
            console.error("\n❌ En feil oppstod under seeding:", error);
        }
    }
}

// Sjekk om placeholders er erstattet før kjøring
if (BRUKER_1_UID.startsWith('<') || BRUKER_2_UID.startsWith('<')) {
    console.error("\nSTOPP: Du må erstatte placeholder-verdiene for 'ownerId' i seed_marketplace.js før du kan kjøre skriptet.");
    console.error("-> Åpne filen og erstatt '<ERSTATT MED EKTE BRUKER-UID 1>' og '<ERSTATT MED EKTE BRUKER-UID 2>' med faktiske bruker-IDer fra Firebase Authentication-fanen i Firebase Console.");
} else {
    seedMarketplace();
}
