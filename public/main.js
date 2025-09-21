import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.7/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/9.6.7/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.6.7/firebase-auth.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  projectId: "skifter-dpp-pilot",
  storageBucket: "skifter-dpp-pilot.appspot.com",
  messagingSenderId: "981751931588",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Function to update UI based on auth state
function setupAuthUI(user) {
    const authContainer = document.getElementById('auth-container');
    if (user) {
        // User is logged in
        authContainer.innerHTML = `
            <span>Velkommen, ${user.email}</span>
            <a href="min-side.html" class="auth-link">Min Side</a>
            <button id="logout-button-main" class="auth-button">Logg ut</button>
        `;
        document.getElementById('logout-button-main').addEventListener('click', () => {
            signOut(auth).then(() => {
                window.location.reload(); // Refresh to update UI
            });
        });
    } else {
        // User is not logged in
        authContainer.innerHTML = `
            <a href="login.html" class="auth-link">Logg inn</a>
            <a href="register.html" class="auth-link">Registrer deg</a>
        `;
    }
}

// Listen for auth state changes
onAuthStateChanged(auth, (user) => {
    setupAuthUI(user);
});


async function displayAvailableProducts() {
    const catalog = document.getElementById('product-catalog');
    if (!catalog) {
        console.error("Error: Product catalog container not found.");
        return;
    }

    try {
        const q = query(collection(db, "products"), where("status", "==", "available"));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            catalog.innerHTML = '<p>Ingen tilgjengelige produkter for øyeblikket. Kom snart tilbake!</p>';
            return;
        }

        let productsHtml = '';
        querySnapshot.forEach((doc) => {
            const product = doc.data();
            const productId = doc.id;
            
            productsHtml += `
                <div class="product-card">
                    <a href="dpp.html?id=${productId}">
                        <img src="${product.imageUrl}" alt="${product.producer} ${product.model}">
                        <div class="product-info">
                            <h3>${product.producer}</h3>
                            <p>${product.model}</p>
                        </div>
                    </a>
                </div>
            `;
        });
        catalog.innerHTML = productsHtml;

    } catch (error) {
        console.error("Error fetching available products: ", error);
        catalog.innerHTML = '<p>Kunne ikke laste produkter. Vennligst prøv igjen senere.</p>';
    }
}

displayAvailableProducts();