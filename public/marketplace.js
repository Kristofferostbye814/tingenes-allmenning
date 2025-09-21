document.addEventListener('DOMContentLoaded', async () => {
    const db = firebase.firestore();
    const grid = document.getElementById('marketplace-grid');
    const loading = document.getElementById('loading-state');

    try {
        // 1. Fetch all active listings
        const listingsSnapshot = await db.collection('marketplace_listings').where('status', '==', 'active').get();

        if (listingsSnapshot.empty) {
            loading.innerHTML = '<p>Ingen produkter er for øyeblikket til salgs.</p>';
            return;
        }

        // 2. Create an array of promises to fetch all related data
        const listingPromises = listingsSnapshot.docs.map(async (listingDoc) => {
            const listingData = listingDoc.data();

            // Get product DPP data
            const productDoc = await listingData.product_dpp_ref.get();
            if (!productDoc.exists) return null;
            const productData = productDoc.data();

            // Get product type data
            const typeDoc = await productData.product_type_ref.get();
            if (!typeDoc.exists) return null;
            const typeData = typeDoc.data();

            return {
                listingId: listingDoc.id,
                price: listingData.price,
                condition: productData.condition,
                productUid: productData.uid, // The full GS1 Digital Link path
                productName: typeData.name,
                manufacturer: typeData.manufacturer,
                // Use a placeholder if image_url is not available
                imageUrl: typeData.image_url || 'https://via.placeholder.com/300x200.png?text=Bilde+mangler'
            };
        });

        // 3. Wait for all data to be fetched
        const listings = (await Promise.all(listingPromises)).filter(Boolean); // filter(Boolean) removes nulls

        if (listings.length === 0) {
            loading.innerHTML = '<p>Kunne ikke laste annonsedata.</p>';
            return;
        }

        // 4. Generate HTML and render the grid
        let gridHTML = '';
        for (const item of listings) {
            gridHTML += `
                <div class="listing-card">
                    <div class="card-image-container">
                        <img src="${item.imageUrl}" alt="${item.productName}">
                    </div>
                    <div class="card-content">
                        <h3 class="card-title">${item.productName}</h3>
                        <p class="card-manufacturer">${item.manufacturer}</p>
                        <p class="card-price">${item.price.toLocaleString('no-NO')} NOK</p>
                        <span class="card-condition">Tilstand: ${item.condition || 'N/A'}</span>
                        <a href="/dpp${item.productUid}" class="card-button">Se Detaljer (DPP)</a>
                    </div>
                </div>
            `;
        }

        grid.innerHTML = gridHTML;
        loading.style.display = 'none';

    } catch (error) {
        console.error("Error loading marketplace:", error);
        loading.innerHTML = '<p>En feil oppsto under lasting av markedsplassen.</p>';
    }
});
