import { firebaseConfig } from './firebase-config.js';

// Initialiser Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// Funksjon for å oppdatere UI med brukerdata og rolle-basert tilgang
const updateUserUI = (user, role) => {
    const userEmailElement = document.getElementById('user-email');
    const userRoleElement = document.getElementById('user-role');
    const adminLink = document.getElementById('admin-link');

    if (userEmailElement && userRoleElement) {
        userEmailElement.textContent = user.email;
        userRoleElement.textContent = role || 'Ukjent';
    }

    // Vis admin-lenke kun for administratorer
    if (adminLink) {
        if (role === 'Administrator') {
            adminLink.style.display = 'inline';
        } else {
            adminLink.style.display = 'none';
        }
    }

    // Håndter rollebasert tilgang for beskyttede elementer
    const protectedElements = document.querySelectorAll('.protected-action');
    if (role === 'Gjest') {
        protectedElements.forEach(el => el.style.display = 'none');
    } else {
        protectedElements.forEach(el => el.style.display = 'inline-block');
    }
};

// Gatekeeper-funksjonen som sjekker auth-status og håndterer tilgang
const gatekeeper = () => {
    auth.onAuthStateChanged(user => {
        const isLoginPage = window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('register.html');
        const isAdminPage = window.location.pathname.endsWith('admin.html');

        if (user) {
            // Bruker er logget inn
            const userDocRef = db.collection('users').doc(user.uid);

            userDocRef.get().then(doc => {
                let userRole = 'Gjest'; // Standard til Gjest
                if (doc.exists) {
                    userRole = doc.data().role;
                }
                updateUserUI(user, userRole);

                // Håndhev tilgang til admin-siden
                if (isAdminPage && userRole !== 'Administrator') {
                    console.warn('Tilgang nektet til admin-siden.');
                    alert('Du har ikke tilgang til denne siden.');
                    window.location.href = 'styringsverktoy.html';
                }

            }).catch(error => {
                console.error("Feil ved henting av brukerdata:", error);
                updateUserUI(user, 'Feil ved lasting');
            });

            if(isLoginPage) {
                 window.location.href = 'styringsverktoy.html';
            }

        } else {
            // Bruker er ikke logget inn
            if (!isLoginPage) {
                console.log("Ingen bruker funnet, videresender til login.");
                window.location.href = 'login.html';
            }
        }
    });
};


// Håndterer innlogging
const handleLogin = () => {
    const loginForm = document.getElementById('login-form');
    if (!loginForm) return;

    const errorMessageDiv = document.getElementById('error-message');

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        auth.signInWithEmailAndPassword(email, password)
            .then(userCredential => {
                console.log("Innlogging vellykket for:", userCredential.user.email);
            })
            .catch(error => {
                console.error("Innloggingsfeil:", error.code, error.message);
                errorMessageDiv.textContent = "Feil e-post eller passord. Vennligst prøv igjen.";
                errorMessageDiv.classList.remove('hidden');
            });
    });
};

// Håndterer utlogging
const handleLogout = () => {
    const logoutButton = document.getElementById('logout-button');
    if (!logoutButton) return;

    logoutButton.addEventListener('click', () => {
        auth.signOut().then(() => {
            console.log('Bruker logget ut.');
        }).catch(error => {
            console.error('Feil ved utlogging:', error);
        });
    });
};

// Initialiser logikken
gatekeeper();
handleLogin();
handleLogout();
