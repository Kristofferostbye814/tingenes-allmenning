
import { db } from './firebase-module.js';
import { doc, updateDoc, addDoc, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js';

document.addEventListener('DOMContentLoaded', () => {
    const updateStatusBtn = document.getElementById('update-status-btn');
    const createRentalBtn = document.getElementById('create-rental-btn');

    updateStatusBtn.addEventListener('click', async () => {
        const productId = document.getElementById('product-id-status').value;
        const newStatus = document.getElementById('new-status').value;

        if (!productId || !newStatus) {
            alert('Vennligst fyll ut både produkt-ID og ny status.');
            return;
        }

        try {
            // Endret til å peke på 'products_dpp'
            const productRef = doc(db, 'products_dpp', productId);
            await updateDoc(productRef, { status: newStatus });
            alert(`Status for produkt ${productId} i 'products_dpp' er oppdatert til ${newStatus}.`);
        } catch (error) {
            console.error('Feil ved oppdatering av status:', error);
            alert(`En feil oppstod: ${error.message}`);
        }
    });

    createRentalBtn.addEventListener('click', async () => {
        const productId = document.getElementById('rental-product-id').value;
        const userId = document.getElementById('user-id').value;

        if (!productId || !userId) {
            alert('Vennligst fyll ut både produkt-ID og bruker-ID.');
            return;
        }

        try {
            await addDoc(collection(db, 'rentals'), {
                productId: productId,
                userId: userId,
                status: 'ACTIVE',
                startDate: serverTimestamp()
            });
            alert(`Leieforhold opprettet for produkt ${productId} av bruker ${userId}.`);
        } catch (error) {
            console.error('Feil ved oppretting av leieforhold:', error);
            alert(`En feil oppstod: ${error.message}`);
        }
    });
});
