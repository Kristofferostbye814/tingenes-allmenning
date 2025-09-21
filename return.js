document.addEventListener('DOMContentLoaded', async () => {
    // Firebase services
    const db = firebase.firestore();
    const storage = firebase.storage();

    const productInfo = document.getElementById('product-info');
    const returnComments = document.getElementById('return-comments');
    const imageUpload = document.getElementById('return-image-upload');
    const progressBar = document.getElementById('upload-progress-bar');
    const finalizeReturnButton = document.getElementById('finalize-return-button');
    const statusMessage = document.getElementById('return-status-message');

    const urlParams = new URLSearchParams(window.location.search);
    const rentalId = urlParams.get('rentalId');
    let currentRentalData = null;

    async function loadReturnData() {
        if (!rentalId) {
            productInfo.innerHTML = '<p class="error">Ingen leie-ID funnet.</p>';
            finalizeReturnButton.disabled = true;
            return;
        }
        try {
            const rentalRef = db.collection('rentals').doc(rentalId);
            const rentalSnap = await rentalRef.get();
            if (!rentalSnap.exists) {
                productInfo.innerHTML = '<p class="error">Fant ikke leieavtalen.</p>';
                finalizeReturnButton.disabled = true;
                return;
            }
            currentRentalData = rentalSnap.data();
            const productRef = db.collection('products').doc(currentRentalData.productId);
            const productSnap = await productRef.get();
            if (productSnap.exists) {
                const product = productSnap.data();
                productInfo.innerHTML = `<h3>Du returnerer: <strong>${product.name}</strong></h3>`;
            } else {
                productInfo.innerHTML = `<h3>Du returnerer et ukjent produkt.</h3>`;
            }
        } catch (error) {
            console.error("Error loading data for return:", error);
            productInfo.innerHTML = '<p class="error">En feil oppstod ved lasting av data.</p>';
        }
    }

    finalizeReturnButton.addEventListener('click', async () => {
        const file = imageUpload.files[0];
        if (!file) {
            alert("Vennligst velg et bilde for å dokumentere tilstanden.");
            return;
        }
        finalizeReturnButton.disabled = true;
        statusMessage.textContent = 'Laster opp bilde...';
        statusMessage.className = 'confirmation';
        statusMessage.style.display = 'block';
        progressBar.style.display = 'block';
        try {
            const imagePath = `return_images/${rentalId}/${new Date().getTime()}_${file.name}`;
            const storageRef = storage.ref(imagePath);
            const uploadTask = storageRef.put(file);
            uploadTask.on('state_changed', 
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    progressBar.style.width = progress + '%';
                },
                (error) => {
                    throw error;
                },
                async () => {
                    const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
                    statusMessage.textContent = 'Oppdaterer leieavtale...';
                    const rentalRef = db.collection('rentals').doc(rentalId);
                    await rentalRef.update({
                        status: 'returned',
                        returnImageUrl: downloadURL,
                        returnTimestamp: firebase.firestore.FieldValue.serverTimestamp(),
                        returnComments: returnComments.value
                    });
                    const productRef = db.collection('products').doc(currentRentalData.productId);
                    await productRef.collection('events').add({
                        title: "Produkt returnert",
                        description: `Leieavtale ${rentalId} ble avsluttet.`,
                        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                        type: 'rental_return'
                    });
                    statusMessage.textContent = 'Retur vellykket! Videresender til kvittering...';
                    statusMessage.className = 'confirmation success';
                    // Redirect to the receipt page after a short delay
                    setTimeout(() => {
                        window.location.href = `receipt.html?rentalId=${rentalId}`;
                    }, 2000);
                }
            );
        } catch (error) {
            console.error("Error finalizing return:", error);
            statusMessage.textContent = 'En feil oppstod under returprosessen.';
            statusMessage.className = 'confirmation error';
            finalizeReturnButton.disabled = false;
        }
    });

    await loadReturnData();
});
