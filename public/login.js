// public/login.js

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const errorMessage = document.getElementById('error-message');
    const googleSignInButton = document.getElementById('google-signin-button');

    // E-post/passord-innlogging
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = loginForm.email.value;
        const password = loginForm.password.value;

        firebase.auth().signInWithEmailAndPassword(email, password)
            .then((userCredential) => {
                // Vellykket innlogging, omdiriger til min-side
                window.location.href = 'min-side.html';
            })
            .catch((error) => {
                errorMessage.textContent = 'Feil e-post eller passord.';
                errorMessage.style.display = 'block';
            });
    });

    // Google-innlogging
    googleSignInButton.addEventListener('click', () => {
        const provider = new firebase.auth.GoogleAuthProvider();
        firebase.auth().signInWithPopup(provider)
            .then((result) => {
                // Vellykket Google-innlogging, omdiriger til min-side
                window.location.href = 'min-side.html';
            })
            .catch((error) => {
                errorMessage.textContent = 'Innlogging med Google feilet. Prøv igjen.';
                errorMessage.style.display = 'block';
                console.error("Google sign-in error:", error);
            });
    });
});
