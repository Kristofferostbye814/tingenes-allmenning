document.addEventListener('DOMContentLoaded', async () => {
    // Firebase services
    const db = firebase.firestore();

    // 1. Get references to HTML elements
    const loadingState = document.getElementById('loading-state');
    const errorState = document.getElementById('error-state');
    const receiptContent = document.getElementById('receipt-content');

    // 2. Get rentalId from URL
    const urlParams = new URLSearchParams(window.location.search);
    const rentalId = urlParams.get('rentalId');

    // 3. Main function to load and display receipt
    async function loadReceipt() {
        if (!rentalId) {
            showError("Ingen leie-ID funnet i URL-en.");
            return;
        }

        try {
            const rentalRef = db.collection('rentals').doc(rentalId);
            const rentalSnap = await rentalRef.get();

            if (!rentalSnap.exists || rentalSnap.data().status !== 'returned') {
                showError("Fant ikke en gyldig, avsluttet leieavtale med denne ID-en.");
                return;
            }
            const rentalData = rentalSnap.data();

            const productRef = db.collection('products').doc(rentalData.productId);
            const productSnap = await productRef.get();
            
            if (!productSnap.exists) {
                 showError("Kunne ikke hente produktinformasjon.");
                 return;
            }
            const productData = productSnap.data();

            // 4. Build the receipt HTML
            buildReceiptHtml(rentalData, productData);
            showContent();

        } catch (error) {
            console.error("Error loading receipt:", error);
            showError("En feil oppstod under lasting av kvitteringen.");
        }
    }

    function buildReceiptHtml(rental, product) {
        const startDate = rental.rentalStart?.toDate ? rental.rentalStart.toDate().toLocaleDateString('no-NO') : 'N/A';
        const returnDate = rental.returnTimestamp?.toDate ? rental.returnTimestamp.toDate().toLocaleDateString('no-NO') : 'N/A';

        receiptContent.innerHTML = `
            <h2>Oppsummering for Leieavtale #${rentalId.substring(0, 7)}...</h2>
            
            <div class="receipt-section">
                <h3>Produkt</h3>
                <p><strong>${product.name}</strong></p>
                <img src="${product.imageUrl}" alt="${product.name}" style="max-width: 150px; border-radius: 8px;">
            </div>

            <div class="receipt-section">
                <h3>Leieperiode</h3>
                <p><strong>Start:</strong> ${startDate}</p>
                <p><strong>Slutt:</strong> ${returnDate}</p>
            </div>

            <div class="receipt-section">
                <h3>Returdokumentasjon</h3>
                <p><strong>Dine kommentarer:</strong> ${rental.returnComments || 'Ingen kommentarer'}</p>
                <p><strong>Bilde ved retur:</strong></p>
                <a href="${rental.returnImageUrl}" target="_blank">
                    <img src="${rental.returnImageUrl}" alt="Returbilde" style="max-width: 300px; border-radius: 8px; margin-top: 10px;">
                </a>
            </div>

            <div class="receipt-section">
                <h3>Økonomi</h3>
                <p><strong>Månedspris:</strong> ${rental.monthlyPrice}</p>
                <p>En eventuell sluttfaktura på ${rental.terminationFee} vil bli sendt separat dersom det er aktuelt.</p>
            </div>
        `;
    }

    // 5. UI state helpers
    function showContent() {
        loadingState.style.display = 'none';
        errorState.style.display = 'none';
        receiptContent.style.display = 'block';
    }

    function showError(message) {
        loadingState.style.display = 'none';
        receiptContent.style.display = 'none';
        errorState.textContent = message;
        errorState.style.display = 'block';
    }

    // 6. Initial Load
    await loadReceipt();
});
