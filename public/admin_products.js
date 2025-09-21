import { initializeFirebase } from './firebase-module.js';
import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    onSnapshot,
    addDoc,
    serverTimestamp,
    query,
    orderBy
} from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
    const app = initializeFirebase();
    const auth = getAuth(app);
    const db = getFirestore(app);

    const authGate = document.getElementById('auth-gate');
    const adminContent = document.getElementById('admin-content');
    const loadingIndicator = document.getElementById('loading-indicator');
    const productTypesTableBody = document.getElementById('product-types-body');
    const addProductTypeForm = document.getElementById('add-product-type-form');
    const formFeedback = document.getElementById('form-feedback');

    onAuthStateChanged(auth, user => {
        if (user) {
            user.getIdTokenResult().then(idTokenResult => {
                const claims = idTokenResult.claims;
                if (claims.admin) {
                    showAdminContent();
                    listenForProductTypes();
                } else {
                    showAuthGate();
                }
            });
        } else {
            showAuthGate();
        }
    });

    function showAdminContent() {
        authGate.style.display = 'none';
        adminContent.style.display = 'block';
    }

    function showAuthGate() {
        authGate.style.display = 'block';
        adminContent.style.display = 'none';
    }

    function listenForProductTypes() {
        const productTypesRef = collection(db, 'product_types');
        const q = query(productTypesRef, orderBy('created_timestamp', 'desc'));

        onSnapshot(q, (snapshot) => {
            loadingIndicator.style.display = 'none';
            productTypesTableBody.innerHTML = ''; // Clear existing table data
            if (snapshot.empty) {
                productTypesTableBody.innerHTML = '<tr><td colspan="4">Ingen produkttyper er registrert ennå.</td></tr>';
                return;
            }
            snapshot.forEach(doc => {
                const productType = doc.data();
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${escapeHTML(productType.name)}</td>
                    <td>${escapeHTML(productType.manufacturer)}</td>
                    <td>${escapeHTML(productType.category)}</td>
                    <td>${escapeHTML(productType.gtin)}</td>
                `;
                productTypesTableBody.appendChild(row);
            });
        }, (error) => {
            console.error("Error listening for product types: ", error);
            loadingIndicator.textContent = 'Feil ved lasting av data.';
        });
    }

    addProductTypeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        formFeedback.textContent = '';

        const name = addProductTypeForm.name.value.trim();
        const manufacturer = addProductTypeForm.manufacturer.value.trim();
        const category = addProductTypeForm.category.value;
        const gtin = addProductTypeForm.gtin.value.trim();

        // Basic validation
        if (!name || !manufacturer || !category || !gtin) {
            formFeedback.textContent = 'Alle felt må fylles ut.';
            formFeedback.style.color = 'red';
            return;
        }

        if (!/^[0-9]{13}$/.test(gtin)) {
             formFeedback.textContent = 'GTIN må bestå av nøyaktig 13 siffer.';
             formFeedback.style.color = 'red';
             return;
        }

        try {
            await addDoc(collection(db, 'product_types'), {
                name: name,
                manufacturer: manufacturer,
                category: category,
                gtin: gtin,
                last_serial_number: 0,
                created_timestamp: serverTimestamp()
            });

            formFeedback.textContent = 'Produkttype lagret!';
            formFeedback.style.color = 'green';
            addProductTypeForm.reset();
            setTimeout(() => formFeedback.textContent = '', 3000);

        } catch (error) {
            console.error("Error adding document: ", error);
            formFeedback.textContent = 'En feil oppstod. Kunne ikke lagre produkttypen.';
            formFeedback.style.color = 'red';
        }
    });

    function escapeHTML(str) {
        return str.toString().replace(/[&<>"']/g, function(match) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                ''': '&#39;'
            }[match];
        });
    }
});
