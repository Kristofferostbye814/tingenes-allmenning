const { initializeApp } = require("firebase/app");
const { getFirestore, doc, setDoc, collection, addDoc } = require("firebase/firestore");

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

async function seedDppStrategy() {
  // 1. Opprett det nye strategiske målet
  const strategicGoalRef = doc(db, "strategic_goals", "dpp_implementation");
  await setDoc(strategicGoalRef, {
    title: "Implementere EU's Digitale Produktpass (DPP)",
    description: "Sikre fremtidig relevans og møte kommende markedskrav ved å bygge funksjonalitet for DPP.",
    category: "Compliance",
    priority: 1,
    createdAt: new Date()
  });

  console.log("Strategisk mål 'dpp_implementation' ble opprettet.");

  // 2. Opprett de første to brukerhistoriene
  const userStoriesCollection = collection(db, "user_stories");

  await addDoc(userStoriesCollection, {
    title: "Utvide datamodell for DPP",
    description: "Som systemarkitekt ønsker jeg å utvide den sentrale datamodellen i Firestore til å inkludere de nødvendige feltene for et Digitalt Produktpass (DPP), slik at vi kan lagre og hente DPP-relatert informasjon.",
    strategicGoal: "dpp_implementation",
    status: "TODO",
    priority: 1,
    createdAt: new Date()
  });

  console.log("Brukerhistorie 1 for datamodell ble opprettet.");

  await addDoc(userStoriesCollection, {
    title: "Definere datastruktur for ComplianceValue",
    description: "Som systemarkitekt ønsker jeg å definere datastrukturen for ComplianceValue, slik at dette kan integreres med den eksisterende prioriteringslogikken.",
    strategicGoal: "dpp_implementation",
    status: "TODO",
    priority: 2,
    createdAt: new Date()
  });

  console.log("Brukerhistorie 2 for datamodell ble opprettet.");

  console.log("\nSeeding av DPP-strategi er fullført!");
}

seedDppStrategy();