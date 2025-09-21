document.addEventListener('DOMContentLoaded', () => {
    const db = firebase.firestore();

    function populateProductTable(products) {
        const tableBody = document.getElementById('product-table-body');
        tableBody.innerHTML = ''; // Clear existing data
        products.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${product.id}</td>
                <td>${product.type}</td>
                <td>${product.status}</td>
                <td>${product.startDate}</td>
                <td>${product.revenuePerProduct.toFixed(2)}</td>
                <td>${product.co2SavedPerProduct}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    function updateKeyMetrics(products) {
        const productsSent = products.length;
        const totalCo2Saved = products.reduce((total, product) => total + product.co2SavedPerProduct, 0);
        const totalRevenue = products.reduce((total, product) => total + product.revenuePerProduct, 0);

        document.getElementById('products-sent').textContent = productsSent;
        document.getElementById('co2-saved').textContent = totalCo2Saved;
        document.getElementById('revenue-generated').textContent = totalRevenue.toFixed(2);
    }

    // Fetch data from Firestore and populate the dashboard
    db.collection('products').get().then((querySnapshot) => {
        const products = [];
        querySnapshot.forEach((doc) => {
            products.push(doc.data());
        });
        populateProductTable(products);
        updateKeyMetrics(products);
    });
});
