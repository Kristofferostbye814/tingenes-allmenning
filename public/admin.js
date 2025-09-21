document.addEventListener('DOMContentLoaded', () => {
    // Enkel passordbeskyttelse for pilot-fasen
    if (!sessionStorage.getItem('isAdminAuthenticated')) {
        const password = prompt("Vennligst skriv inn admin-passord:");
        if (password !== "pilot123") {
            alert("Feil passord. Tilgang nektet.");
            document.body.innerHTML = "<h1>Tilgang nektet</h1>";
            return;
        } else {
            sessionStorage.setItem('isAdminAuthenticated', 'true');
        }
    }

    const db = firebase.firestore();
    const auth = firebase.auth();

    const availableProductsSelect = document.getElementById('available-products');
    const listingForm = document.getElementById('create-listing-form');
    const feedbackContainer = document.getElementById('listing-feedback-container');

    // Function to populate the dropdown with available products
    async function populateAvailableProducts() {
        availableProductsSelect.innerHTML = '<option value="">Laster produkter...</option>';
        try {
            const productsSnapshot = await db.collection('products_dpp').where('status', '==', 'available').get();
            
            if (productsSnapshot.empty) {
                availableProductsSelect.innerHTML = '<option value="">Ingen tilgjengelige produkter funnet</option>';
                return;
            }

            let optionsHTML = '';
            for (const doc of productsSnapshot.docs) {
                const product = doc.data();
                const productTypeDoc = await product.product_type_ref.get();
                const productTypeName = productTypeDoc.exists ? productTypeDoc.data().name : 'Ukjent Produkttype';
                const serial = product.uid.split('/21/')[1] || 'N/A';

                optionsHTML += `<option value="${doc.id}">${productTypeName} (SN: ${serial})</option>`;
            }
            availableProductsSelect.innerHTML = optionsHTML;

        } catch (error) {
            console.error("Error fetching available products:", error);
            availableProductsSelect.innerHTML = '<option value="">Feil ved lasting</option>';
            feedbackContainer.innerHTML = `<p class="error">Kunne ikke laste tilgjengelige produkter. Se konsoll.</p>`;
        }
    }

    // Handle the form submission to create a new listing
    listingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        feedbackContainer.innerHTML = ''; // Clear previous feedback

        const productId = availableProductsSelect.value;
        const price = Number(document.getElementById('listing-price').value);

        if (!productId || price <= 0) {
            feedbackContainer.innerHTML = `<p class="error">Vennligst velg et produkt og oppgi en gyldig pris.</p>`;
            return;
        }

        try {
            const batch = db.batch();

            // 1. Create the new marketplace listing
            const listingRef = db.collection('marketplace_listings').doc();
            batch.set(listingRef, {
                product_dpp_ref: db.collection('products_dpp').doc(productId),
                price: price,
                currency: 'NOK',
                status: 'active',
                created_timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });

            // 2. Update the product's status to 'listed'
            const productRef = db.collection('products_dpp').doc(productId);
            batch.update(productRef, { status: 'listed' });

            // Commit the batch
            await batch.commit();

            feedbackContainer.innerHTML = `<p>Annonsen ble opprettet! Produktet er nå listet på markedsplassen.</p>`;
            listingForm.reset();
            
            // Repopulate the dropdown to remove the just-listed product
            await populateAvailableProducts();

        } catch (error) {
            console.error("Error creating listing:", error);
            feedbackContainer.innerHTML = `<p class="error">En feil oppstod under opprettelse av annonsen. Se konsollen for detaljer.</p>`;
        }
    });

    // Initial population of the dropdown
    auth.onAuthStateChanged(user => {
        if (user || sessionStorage.getItem('isAdminAuthenticated')) {
            populateAvailableProducts();
        }
    });
});
