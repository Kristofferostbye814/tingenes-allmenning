const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, updateDoc, collection, query, limit, getDocs } = require("firebase/firestore");

// Your web app's Firebase configuration
const firebaseConfig = {
  projectId: "skifter-dpp-pilot",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91",
  storageBucket: "skifter-dpp-pilot.firebasestorage.app",
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  messagingSenderId: "981751931588"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seedDppStructure() {
  // 1. Opprett en dummy-fil i products_dpp for å initiere samlingen
  const dppDataRef = doc(db, "products_dpp", "dummy_product_for_init");
  await setDoc(dppDataRef, {
    product_identification: {},
    materials: {},
    sustainability_performance: {},
    circularity: {},
    supply_chain_compliance: {},
    metadata: {
      dpp_status: "NOT_REQUIRED"
    }
  });

  console.log("Samlingen 'products_dpp' ble initiert.");

  // 2. Hent den første user story dynamisk
  const userStoriesCollection = collection(db, "user_stories");
  const q = query(userStoriesCollection, limit(1));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    console.error("Feil: Fant ingen dokumenter i 'user_stories'-samlingen. Kan ikke oppdatere.");
    return;
  }

  const firstUserStoryDoc = querySnapshot.docs[0];
  const userStoryRef = doc(db, "user_stories", firstUserStoryDoc.id);

  // Oppdater user story med det offisielle feltnavnet 'dpp_impact_score'
  await updateDoc(userStoryRef, {
    dpp_impact_score: 5 // Eksempelverdi
  });

  console.log(`User story '${firstUserStoryDoc.id}' ble oppdatert med 'dpp_impact_score'.`);
  console.log("\nSeeding av DPP-datastruktur er fullført!");
}

seedDppStructure();
