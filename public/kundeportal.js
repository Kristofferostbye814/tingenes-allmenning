
const firebaseConfig = {
  apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain: "skifter-dpp-pilot.firebaseapp.com",
  projectId: "skifter-dpp-pilot",
  storageBucket: "skifter-dpp-pilot.appspot.com",
  messagingSenderId: "981751931588",
  appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const productGrid = document.getElementById('product-grid');

if (productGrid) {
    db.collection("products_dpp").where("status", "==", "AVAILABLE").get().then((querySnapshot) => {
        if (querySnapshot.empty) {
            productGrid.innerHTML = '<p>Ingen produkter tilgjengelig for øyeblikket.</p>';
            return;
        }

        let productsHTML = '';
        querySnapshot.forEach((doc) => {
            const product = doc.data();
            const imageUrl = product.image_url ? product.image_url : 'https://via.placeholder.com/300'; // Fallback image

            productsHTML += `
                <div class="product-card">
                    <img src="${imageUrl}" alt="${product.identification.model}" class="product-card-image">
                    <div class="product-card-content">
                        <h3>${product.identification.manufacturer} ${product.identification.model}</h3>
                        <p class="price">Kr ${product.circularity.price_monthly} / måned</p>
                        <a href="product_detail.html?id=${doc.id}" class="cta-button">Les mer og lei</a>
                    </div>
                </div>
            `;
        });

        productGrid.innerHTML = productsHTML;
    }).catch((error) => {
        console.error("Error getting documents: ", error);
        productGrid.innerHTML = '<p>En feil oppstod under lasting av produkter.</p>';
    });
}
