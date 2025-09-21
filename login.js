// login.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

async function getFirebaseConfig() {
    const response = await fetch('/__/firebase/init.json');
    return await response.json();
}

async function initializeFirebase() {
    const firebaseConfig = await getFirebaseConfig();
    const app = initializeApp(firebaseConfig);
    console.log("Firebase app initialized:", app.name);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();

    const googleSignInBtn = document.getElementById('google-signin-btn');
    const feedbackMessage = document.getElementById('feedback-message');

    // Redirect if user is already logged in
    onAuthStateChanged(auth, (user) => {
        if (user) {
            window.location.href = 'partner_dashboard.html';
        }
    });

    googleSignInBtn.addEventListener('click', async () => {
        try {
            const result = await signInWithPopup(auth, provider);
            // The user is signed in.
            // The onAuthStateChanged observer will handle the redirect.
            feedbackMessage.textContent = 'Successfully signed in! Redirecting...';
            feedbackMessage.style.color = 'green';
        } catch (error) {"console.error("Error during Google sign-in:", error);
            feedbackMessage.textContent = 'Failed to sign in. Please try again.';
            feedbackMessage.style.color = 'red';
        }
    });
}

initializeFirebase();
