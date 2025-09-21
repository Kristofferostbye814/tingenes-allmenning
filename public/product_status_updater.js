
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getFirestore, doc, updateDoc } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

const firebaseConfig = {
  "projectId": "skifter-dpp-pilot",
  "appId": "1:981751931588:web:f2868f83f9f3bfe6155f91",
  "storageBucket": "skifter-dpp-pilot.firebasestorage.app",
  "apiKey": "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  "authDomain": "skifter-dpp-pilot.firebaseapp.com",
  "messagingSenderId": "981751931588"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const updateForm = document.getElementById('update-form');
const resultDiv = document.getElementById('result');

updateForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const productId = document.getElementById('product-id').value;
    const newStatus = document.getElementById('new-status').value;

    const productRef = doc(db, 'products_dpp', productId);

    updateDoc(productRef, { status: newStatus })
        .then(() => {
            resultDiv.innerHTML = `<p>Status for produkt ${productId} er oppdatert til ${newStatus}.</p>`;
            resultDiv.style.color = 'green';
        })
        .catch(error => {
            resultDiv.innerHTML = `<p>Feil ved oppdatering av status: ${error.message}</p>`;
            resultDiv.style.color = 'red';
        });
});
