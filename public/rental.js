document.addEventListener('DOMContentLoaded', async () => {
    const productDetailsSummary = document.getElementById('product-details-summary');
    const termsAcceptance = document.getElementById('terms-acceptance');
    const confirmRentalButton = document.getElementById('confirm-rental-button');
    const confirmationMessage = document.getElementById('confirmation-message');
    const postRentalActions = document.getElementById('post-rental-actions');
    const loginPrompt = document.getElementById('login-prompt');

    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    let productData = null;
    let currentUser = null;

    // Sjekk brukerens autentiseringsstatus
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            currentUser = user;
            console.log("Bruker er logget inn:", currentUser.uid);
            loginPrompt.style.display = 'none';
            await loadProductSummary();
        } else {
            currentUser = null;
            console.log("Ingen bruker logget inn.");
            loginPrompt.style.display = 'block';
            confirmRentalButton.disabled = true;
            productDetailsSummary.innerHTML = '<p>Vennligst logg inn for å se produktdetaljer.</p>';
        }
    });

    async function loadProductSummary() {
        if (!productId) {
            productDetailsSummary.innerHTML = '<p class="error">Kunne ikke finne produkt-ID.</p>';
            return;
        }

        try {
            const docRef = db.collection('products').doc(productId);
            const docSnap = await docRef.get();

            if (docSnap.exists) {
                productData = docSnap.data();

                if (productData.status !== 'available') {
                    productDetailsSummary.innerHTML = `<p class="error">Dette produktet er for øyeblikket ikke tilgjengelig for utleie (status: ${productData.status}).</p>`;
                    confirmRentalButton.style.display = 'none';
                    return;
                }

                const productName = `${productData.producer} ${productData.model}`;
                productDetailsSummary.innerHTML = `
                    <h3>Du er i ferd med å leie:</h3>
                    <p><strong>${productName}</strong></p>
                    <img src="${productData.imageUrl || 'https://via.placeholder.com/200'}" alt="Bilde av ${productName}" style="max-width: 200px; border-radius: 8px;">
                `;
                document.getElementById('rental-price').textContent = `${productData.price} kr/mnd`;
                document.getElementById('termination-fee').textContent = '499 kr'; // Bør hentes dynamisk
            } else {
                productDetailsSummary.innerHTML = '<p class="error">Fant ikke produktet.</p>';
            }
        } catch (error) {
            console.error("Error loading product summary: ", error);
            productDetailsSummary.innerHTML = '<p class="error">Noe gikk galt.</p>';
        }
    }

    termsAcceptance.addEventListener('change', () => {
        if (currentUser) {
            confirmRentalButton.disabled = !termsAcceptance.checked;
        }
    });

    confirmRentalButton.addEventListener('click', async () => {
        if (!currentUser) {
            alert("Du må være logget inn for å leie.");
            return;
        }

        confirmRentalButton.disabled = true;
        termsAcceptance.disabled = true;
        confirmRentalButton.textContent = 'Behandler...';

        try {
            const initiateVippsPayment = functions.https.callable('initiateVippsPayment');
            const result = await initiateVippsPayment({
                productId: productId,
                rentalDays: 30 // Fast leieperiode på 30 dager
            });

            // Omdiriger brukeren til Vipps for betaling
            if (result.data && result.data.paymentUrl) {
                window.location.href = result.data.paymentUrl;
            } else {
                throw new Error('Mottok ikke en gyldig betalings-URL fra serveren.');
            }

        } catch (error) {
            console.error("Feil ved kall til initiateVippsPayment: ", error);
            confirmationMessage.innerHTML = `En feil oppstod under klargjøring for betaling: ${error.message}`;
            confirmationMessage.className = 'confirmation error';
            confirmationMessage.style.display = 'block';
            confirmRentalButton.disabled = false;
            termsAcceptance.disabled = false;
            confirmRentalButton.textContent = 'Bekreft og Betal med Vipps';
        }
    });
});
