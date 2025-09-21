import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  projectId: "skifter-dpp-pilot",
  storageBucket: "skifter-dpp-pilot.firebasestorage.app",
  messagingSenderId: "981751931588",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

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
