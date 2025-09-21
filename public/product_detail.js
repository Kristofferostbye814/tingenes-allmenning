document.addEventListener('DOMContentLoaded', () => {

    const firebaseConfig = {
      apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
      authDomain: "skifter-dpp-pilot.firebaseapp.com",
      projectId: "skifter-dpp-pilot",
      storageBucket: "skifter-dpp-pilot.appspot.com",
      messagingSenderId: "981751931588",
      appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
    };

    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');

    const productNameEl = document.getElementById('product-name');
    const productPriceEl = document.getElementById('product-price');
    const productImageEl = document.getElementById('product-image');
    const repairScoreEl = document.getElementById('repair-score');
    const materialInfoEl = document.getElementById('material-info');

    if (productId) {
        const docRef = db.collection("products_dpp").doc(productId);

        docRef.get().then((doc) => {
            if (doc.exists) {
                const product = doc.data();

                // Populate the page with product data
                productNameEl.textContent = `${product.identification.manufacturer} ${product.identification.model}`;
                productPriceEl.textContent = `Kr ${product.circularity.price_monthly} / måned`;
                productImageEl.src = product.image_url || 'https://via.placeholder.com/600x600.png?text=Bilde+mangler';
                
                // Digital Product Pass data
                const repairScore = product.dpp?.repair_score;
                repairScoreEl.textContent = repairScore ? `${repairScore}/10` : 'N/A';

                const materials = product.dpp?.materials;
                if (materials && materials.length > 0) {
                    let materialHTML = '<ul>';
                    materials.forEach(material => {
                        materialHTML += `<li>${material.name}: ${material.percentage}%</li>`;
                    });
                    materialHTML += '</ul>';
                    materialInfoEl.innerHTML = materialHTML;
                } else {
                    materialInfoEl.textContent = 'Data om materialer er ikke tilgjengelig.';
                }

            } else {
                productNameEl.textContent = 'Produkt ikke funnet';
                console.error("No such document!");
            }
        }).catch((error) => {
            productNameEl.textContent = 'Feil ved lasting';
            console.error("Error getting document:", error);
        });
    } else {
        productNameEl.textContent = 'Ingen produkt-ID';
        console.error("No product ID found in URL");
    }
});
