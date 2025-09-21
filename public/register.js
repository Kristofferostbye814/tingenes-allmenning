import { firebaseConfig } from './firebase-config.js';

// Initialiser Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

const handleRegistration = () => {
    const registerForm = document.getElementById('register-form');
    if (!registerForm) return; 

    const errorMessageDiv = document.getElementById('error-message');

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        // Passord-sjekk
        if (password !== confirmPassword) {
            errorMessageDiv.textContent = "Passordene er ikke like.";
            errorMessageDiv.classList.remove('hidden');
            return;
        }

        // Opprett bruker i Auth
        auth.createUserWithEmailAndPassword(email, password)
            .then(userCredential => {
                const user = userCredential.user;
                console.log("Bruker opprettet i Auth:", user.uid);

                // Opprett dokument i Firestore
                return db.collection('users').doc(user.uid).set({
                    email: user.email,
                    role: 'Gjest',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            })
            .then(() => {
                console.log("Brukerdokument opprettet i Firestore.");
                // Videresend til hovedsiden etter vellykket registrering
                window.location.href = 'styringsverktoy.html';
            })
            .catch(error => {
                console.error("Feil ved registrering:", error.code, error.message);
                errorMessageDiv.textContent = error.message;
                errorMessageDiv.classList.remove('hidden');
            });
    });
};

handleRegistration();
