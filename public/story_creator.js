import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js';
import { getFirestore, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js';

const firebaseConfig = {
  projectId: "skifter-dpp-pilot",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91",
  storageBucket: "skifter-dpp-pilot.firebasestorage.app",
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  messagingSenderId: "981751931588"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('story-creator-form');
    const taskTypeSelect = document.getElementById('taskType');
    const regulatoryFields = document.getElementById('regulatory-fields');
    const regulatoryDeadlineInput = document.getElementById('regulatoryDeadline');
    const dppImpactScoreSlider = document.getElementById('dpp_impact_score');
    const dppImpactScoreValue = document.getElementById('dpp_impact_score_value');

    // Vis/skjul felt for regulatorisk frist basert på valg
    taskTypeSelect.addEventListener('change', () => {
        if (taskTypeSelect.value === 'REGULATORY') {
            regulatoryFields.classList.remove('hidden');
            regulatoryDeadlineInput.required = true;
        } else {
            regulatoryFields.classList.add('hidden');
            regulatoryDeadlineInput.required = false;
        }
    });
    
    // Oppdater verdien som vises ved siden av slideren
    dppImpactScoreSlider.addEventListener('input', () => {
        dppImpactScoreValue.textContent = dppImpactScoreSlider.value;
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        // Hent verdier fra skjemaet
        const title = document.getElementById('title').value;
        const description = document.getElementById('description').value;
        const estimated_effort = parseInt(document.getElementById('estimated_effort').value, 10);
        const taskType = document.getElementById('taskType').value;
        const regulatoryDeadline = document.getElementById('regulatoryDeadline').value;
        const dppImpactScore = parseInt(dppImpactScoreSlider.value, 10);
        const dppTargetCategory = document.getElementById('dpp_target_category').value;

        // Bygg User Story-objektet
        const newUserStory = {
            title: title,
            description: description,
            estimated_effort: estimated_effort,
            taskType: taskType,
            status: 'TODO', // Alltid start som TODO
            createdAt: serverTimestamp()
        };

        // Legg til regulatorisk frist KUN hvis det er relevant
        if (taskType === 'REGULATORY' && regulatoryDeadline) {
            newUserStory.regulatoryDeadline = new Date(regulatoryDeadline);
        }
        
        // Legg til DPP-felter KUN hvis de har meningsfulle verdier
        if (dppImpactScore > 0) {
            newUserStory.dpp_impact_score = dppImpactScore;
        }
        if (dppTargetCategory) {
            newUserStory.dpp_target_category = dppTargetCategory;
        }

        try {
            // Lagre til Firestore
            const docRef = await addDoc(collection(db, 'user_stories'), newUserStory);
            
            alert(`User Story opprettet med ID: ${docRef.id}`);
            form.reset(); // Tøm skjemaet
            regulatoryFields.classList.add('hidden'); // Skjul frist-feltet igjen
            dppImpactScoreValue.textContent = '0'; // Nullstill slider-verdien

        } catch (error) {
            console.error("Feil ved lagring av User Story: ", error);
            alert("En feil oppstod. Kunne ikke lagre User Story.");
        }
    });
});
