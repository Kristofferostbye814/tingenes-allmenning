document.addEventListener('DOMContentLoaded', function() {
    // --- FIREBASE KONFIGURASJON ---
    const firebaseConfig = {
        apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
        authDomain: "skifter-dpp-pilot.firebaseapp.com",
        projectId: "skifter-dpp-pilot",
        storageBucket: "skifter-dpp-pilot.appspot.com",
        messagingSenderId: "981751931588",
        appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
    };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    // --- UI ELEMENTER ---
    const storySelect = document.getElementById('user-story-select');
    const goalsContainer = document.getElementById('strategic-goals-checkboxes');
    const updateButton = document.getElementById('update-button');
    const feedbackMessage = document.getElementById('feedback-message');

    // --- DATAINNLASTING ---
    async function loadInitialData() {
        try {
            // Hent User Stories som venter
            const storiesSnapshot = await db.collection("user_stories").where("status", "==", "Venter").get();
            storySelect.innerHTML = ''; // Tøm listen
            storiesSnapshot.forEach(doc => {
                const option = document.createElement('option');
                option.value = doc.id;
                option.textContent = doc.data().title;
                storySelect.appendChild(option);
            });

            // Hent Strategiske Mål
            const goalsSnapshot = await db.collection("dashboard_data").doc("strategic_goals").get();
            goalsContainer.innerHTML = ''; // Tøm listen
            if (goalsSnapshot.exists) {
                const goals = goalsSnapshot.data().goals;
                goals.forEach(goal => {
                    const div = document.createElement('div');
                    div.className = 'flex items-center';
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.id = goal.id;
                    checkbox.value = goal.id;
                    checkbox.className = 'h-4 w-4 bg-gray-700 border-gray-600 text-yellow-500 focus:ring-yellow-500';
                    const label = document.createElement('label');
                    label.htmlFor = goal.id;
                    label.textContent = goal.name; // KORRIGERT: Endret fra 'title' tilbake til 'name'
                    label.className = 'ml-2 text-white';
                    div.appendChild(checkbox);
                    div.appendChild(label);
                    goalsContainer.appendChild(div);
                });
            }
        } catch (error) {
            console.error("Feil ved lasting av data:", error);
            feedbackMessage.textContent = "Klarte ikke å laste inn data. Sjekk konsollen.";
            feedbackMessage.className = "text-center mt-4 text-red-400";
        }
    }

    // --- OPPDATERINGSFUNKSJON ---
    updateButton.addEventListener('click', async () => {
        const storyId = storySelect.value;
        if (!storyId) {
            alert("Vennligst velg en user story.");
            return;
        }

        const estimertVerdi = parseInt(document.getElementById('estimert-verdi').value, 10);
        const innsats = parseInt(document.getElementById('innsats').value, 10);
        const risiko = parseInt(document.getElementById('risiko').value, 10);

        const selectedGoals = [];
        goalsContainer.querySelectorAll('input[type="checkbox"]:checked').forEach(checkbox => {
            selectedGoals.push(checkbox.value);
        });

        const dataToUpdate = {
            Estimert_Verdi: estimertVerdi,
            Innsats: innsats,
            Risiko: risiko,
            strategicGoals: selectedGoals
        };

        try {
            await db.collection("user_stories").doc(storyId).update(dataToUpdate);
            feedbackMessage.textContent = `'${storySelect.options[storySelect.selectedIndex].text}' er oppdatert!`;
            feedbackMessage.className = "text-center mt-4 text-green-400";
            setTimeout(() => feedbackMessage.textContent = '', 4000);
        } catch (error) {
            console.error("Feil ved oppdatering:", error);
            feedbackMessage.textContent = "Oppdatering feilet. Sjekk konsollen.";
            feedbackMessage.className = "text-center mt-4 text-red-400";
        }
    });

    // --- KJØR ---
    loadInitialData();
});