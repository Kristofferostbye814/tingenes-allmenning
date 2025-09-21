document.addEventListener('DOMContentLoaded', async () => {
    const content = document.getElementById('dpp-content');
    const loading = document.getElementById('loading-state');
    const error = document.getElementById('error-state');

    // --- 1. Initialize Firebase ---
    const firebaseConfig = {
        apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
        authDomain: "skifter-dpp-pilot.firebaseapp.com",
        projectId: "skifter-dpp-pilot",
        storageBucket: "skifter-dpp-pilot.firebasestorage.app",
        messagingSenderId: "981751931588",
        appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
    };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    try {
        // --- 2. Get Product UID from URL ---
        const path = window.location.pathname;
        const uid = path.replace('/dpp', ''); // Example: /01/7090099123451/21/101

        if (!uid) {
            throw new Error("No product ID found in URL");
        }

        // --- 3. Fetch Product Data from Firestore ---
        const productsRef = db.collection('products_dpp');
        const snapshot = await productsRef.where('uid', '==', uid).limit(1).get();

        if (snapshot.empty) {
            throw new Error(`Product with UID ${uid} not found.`);
        }

        const productDoc = snapshot.docs[0];
        const productData = productDoc.data();

        // --- 4. Fetch Linked Product Type Data ---
        if (!productData.product_type_ref) {
            throw new Error("Product is missing a reference to its product type.");
        }
        const typeDoc = await productData.product_type_ref.get();
        if (!typeDoc.exists) {
            throw new Error("Referenced product type not found.");
        }
        const typeData = typeDoc.data();

        // --- 5. Populate HTML with data ---
        document.getElementById('product-name').textContent = typeData.name || 'N/A';
        document.getElementById('product-manufacturer').textContent = typeData.manufacturer || 'N/A';
        document.getElementById('product-gtin').textContent = typeData.gtin || 'N/A';
        document.getElementById('product-serial').textContent = uid.split('/21/')[1] || 'N/A';
        document.getElementById('product-uid').textContent = productData.uid;
        document.getElementById('product-condition').textContent = productData.condition || 'N/A';
        
        // Format the timestamp
        let creationDate = 'N/A';
        if (productData.created_timestamp && productData.created_timestamp.toDate) {
            creationDate = productData.created_timestamp.toDate().toLocaleDateString('no-NO', {
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
        }
        document.getElementById('creation-date').textContent = creationDate;

        // --- 6. Show the content ---
        loading.style.display = 'none';
        content.style.display = 'block';

    } catch (err) {
        console.error("Error loading DPP:", err);
        // Show error message
        loading.style.display = 'none';
        error.style.display = 'block';
    }
});
