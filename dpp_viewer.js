document.addEventListener('DOMContentLoaded', () => {
    // Initialiser Firebase
    if (typeof firebase === 'undefined') {
        console.error('Firebase-konfigurasjon mangler. Sørg for at firebase-config.js er lastet inn.');
        return;
    }
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const functions = firebase.functions();
    const auth = firebase.auth();

    // Hent elementreferanser
    const productNameEl = document.getElementById('product-name');
    const productDescriptionEl = document.getElementById('product-description');
    const productImageEl = document.getElementById('product-image');
    const deviationAcceptanceSection = document.getElementById('deviation-acceptance-section');
    const deviationsListEl = document.getElementById('deviations-list');
    const deviationsForm = document.getElementById('deviations-form');
    const acceptButton = document.getElementById('accept-button');
    const confirmationSection = document.getElementById('confirmation-section');
    const authStatusEl = document.getElementById('auth-status');
    const errorMessageEl = document.getElementById('error-message');

    let productId = null;
    let deviationCheckboxes = [];
    let currentUser = null;

    // Autentiseringslytter
    auth.onAuthStateChanged(user => {
        currentUser = user;
        if (user) {
            authStatusEl.style.display = 'none';
            checkAllCheckboxes(); // Sjekk status på nytt i tilfelle boksene allerede var krysset av
        } else {
            authStatusEl.style.display = 'block';
            acceptButton.disabled = true;
        }
    });

    // Funksjon for å hente produkt-ID fra URL
    const getProductIdFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        return params.get('productId');
    };

    // Funksjon for å laste produktinformasjon og avvik
    const loadProductData = async (id) => {
        if (!id) {
            productNameEl.textContent = 'Produkt ikke funnet.';
            return;
        }

        try {
            const productRef = db.collection('products').doc(id);
            const productDoc = await productRef.get();

            if (!productDoc.exists) {
                productNameEl.textContent = 'Produktet finnes ikke.';
                return;
            }

            const productData = productDoc.data();
            productNameEl.textContent = productData.name || 'Ukjent produkt';
            productDescriptionEl.textContent = productData.description || '';
            productImageEl.src = productData.imageUrl || '';

            const deviationsRef = productRef.collection('deviations');
            const deviationsSnapshot = await deviationsRef.get();

            if (deviationsSnapshot.empty) {
                deviationAcceptanceSection.style.display = 'none';
            } else {
                deviationAcceptanceSection.style.display = 'block';
                deviationsSnapshot.forEach(doc => {
                    const deviation = doc.data();
                    const deviationId = doc.id;

                    const label = document.createElement('label');
                    label.classList.add('deviation-item');
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.value = deviationId;
                    checkbox.required = true;
                    checkbox.classList.add('deviation-checkbox');
                    const description = document.createElement('span');
                    description.textContent = deviation.description;

                    label.appendChild(checkbox);
                    label.appendChild(description);
                    deviationsListEl.appendChild(label);
                    deviationCheckboxes.push(checkbox);
                });

                deviationCheckboxes.forEach(cb => {
                    cb.addEventListener('change', checkAllCheckboxes);
                });
            }
        } catch (error) {
            console.error('Feil ved lasting av produktdata:', error);
            productNameEl.textContent = 'Feil ved lasting.';
        }
    };

    const checkAllCheckboxes = () => {
        const allChecked = deviationCheckboxes.every(cb => cb.checked);
        acceptButton.disabled = !allChecked || !currentUser;
    };

    deviationsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) {
            errorMessageEl.textContent = 'Du må være logget inn for å akseptere.';
            errorMessageEl.style.display = 'block';
            return;
        }

        acceptButton.disabled = true;
        acceptButton.textContent = 'Lagrer...';
        errorMessageEl.style.display = 'none';

        const acceptedDeviations = deviationCheckboxes.filter(cb => cb.checked).map(cb => cb.value);

        try {
            const acceptDppDeviations = functions.httpsCallable('acceptDppDeviations');
            const result = await acceptDppDeviations({ productId, acceptedDeviations });

            if (result.data.success) {
                deviationAcceptanceSection.style.display = 'none';
                confirmationSection.style.display = 'block';
            } else {
                throw new Error(result.data.message || 'En ukjent feil oppsto.');
            }
        } catch (error) {
            console.error('Feil ved kall til acceptDppDeviations:', error);
            errorMessageEl.textContent = `Feil: ${error.message}`;
            errorMessageEl.style.display = 'block';
            acceptButton.disabled = false;
            acceptButton.textContent = 'Aksepter og fortsett';
        }
    });

    // Initialiser siden
    productId = getProductIdFromUrl();
    loadProductData(productId);
});
