
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getFirestore, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

// --- Initialisering av Firebase ---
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

// --- Hovedlogikk ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Hent kategorinavn fra URL
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');

    const pageTitle = document.getElementById('page-title');
    const productContainer = document.getElementById('product-list-container');

    if (category) {
        const formattedCategory = category.charAt(0).toUpperCase() + category.slice(1);
        pageTitle.textContent = `Produkter med manglende data for: ${formattedCategory}`;
        // 2. Hent og vis produkter
        fetchAndDisplayNonCompliantProducts(category, productContainer);
    } else {
        pageTitle.textContent = 'Feil: Kategori ikke spesifisert';
        productContainer.innerHTML = '<p class="text-red-500">Kunne ikke laste produkter fordi ingen kategori ble funnet i URL-en.</p>';
    }
});

/**
 * Henter produkter fra en gitt kategori som ikke er compliant og viser dem.
 * @param {string} category - Kategorien som skal spørres.
 * @param {HTMLElement} container - HTML-elementet hvor listen skal vises.
 */
async function fetchAndDisplayNonCompliantProducts(category, container) {
    try {
        // 3. Bygg Firestore-spørring
        const productsRef = collection(db, 'products_dpp');
        const q = query(productsRef, 
            where('category', '==', category),
            where('dpp_compliant', '==', false)
        );

        // 4. Utfør spørring
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            container.innerHTML = '<p class="text-green-400">Godt jobbet! Ingen produkter med manglende data ble funnet i denne kategorien.</p>';
            return;
        }

        // 5. Render produktliste
        let productsHtml = '<ul class="space-y-4">';
        querySnapshot.forEach((doc) => {
            const product = doc.data();
            const productId = doc.id;
            productsHtml += `
                <li class="p-4 bg-gray-700 rounded-lg flex justify-between items-center transition-colors hover:bg-gray-600">
                    <div>
                        <p class="font-semibold text-white">${product.product_name || 'Ukjent produkt'}</p>
                        <p class="text-sm text-gray-400">Produkt ID: ${productId}</p>
                    </div>
                    <a href="#" class="text-sm font-medium text-blue-400 hover:text-blue-300">Rediger data &rarr;</a>
                </li>
            `;
        });
        productsHtml += '</ul>';

        container.innerHTML = productsHtml;

    } catch (error) {
        console.error("Feil under henting av produkter:", error);
        container.innerHTML = `<p class="text-red-500">En feil oppstod under lasting av produktdata. Sjekk konsollen for detaljer.</p>`;
    }
}
