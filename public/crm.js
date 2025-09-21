import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-auth.js';
import { app } from './firebase-config.js';

const db = getFirestore(app);
const auth = getAuth(app);

// Form and Input elements
const newCustomerForm = document.getElementById('new-customer-form');
const customerPhoneInput = document.getElementById('customer-phone');
const customerNameInput = document.getElementById('customer-name');
const submitButton = newCustomerForm.querySelector('button[type="submit"]');

// Display and feedback elements
const customerListDiv = document.getElementById('customer-list');
const customerListLoader = document.getElementById('customer-list-loader');
const feedbackMessage = document.getElementById('feedback-message');
const userEmailSpan = document.getElementById('user-email');

// --- AUTHENTICATION ---
onAuthStateChanged(auth, user => {
    if (user) {
        if(userEmailSpan) userEmailSpan.textContent = user.email;
        loadCustomers();
    } else {
        window.location.href = 'auth.html';
    }
});

// --- EVENT LISTENER: ADD CUSTOMER ---
newCustomerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const phoneNumber = customerPhoneInput.value.trim();
    const name = customerNameInput.value.trim();

    if (!phoneNumber) {
        showFeedback('Telefonnummer er påkrevd.', 'error');
        return;
    }

    // Disable button to prevent multiple submissions
    submitButton.disabled = true;
    submitButton.textContent = 'Registrerer...';

    try {
        await addDoc(collection(db, 'customers'), {
            phone_number: phoneNumber,
            name: name || '', 
            created_timestamp: serverTimestamp()
        });
        showFeedback('Kunde ble registrert! Listen er oppdatert.', 'success');
        newCustomerForm.reset();
        await loadCustomers(); // Wait for the list to refresh
    } catch (error) {
        console.error('Feil ved registrering av kunde:', error);
        showFeedback(`En feil oppstod. Databasen svarte med: ${error.message}`, 'error');
    } finally {
        // Re-enable button in all cases
        submitButton.disabled = false;
        submitButton.textContent = 'Registrer';
    }
});

// --- FUNCTION: LOAD CUSTOMERS ---
async function loadCustomers() {
    customerListLoader.style.display = 'block';
    customerListDiv.innerHTML = '';

    try {
        const q = query(collection(db, 'customers'), orderBy('created_timestamp', 'desc'));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            customerListDiv.innerHTML = '<p class="text-gray-500">Ingen kunder registrert ennå.</p>';
        } else {
            querySnapshot.forEach(doc => {
                const customer = doc.data();
                const customerId = doc.id;

                const customerElement = document.createElement('a');
                customerElement.href = `customer-profile.html?id=${customerId}`;
                customerElement.className = 'customer-item block p-4 bg-gray-700 rounded-lg hover:bg-gray-600 transition-all';
                
                const nameDisplay = customer.name ? customer.name : 'Navn ikke angitt';

                customerElement.innerHTML = `
                    <h3 class="font-semibold text-white">${nameDisplay}</h3>
                    <p class="text-sm text-gray-400">${customer.phone_number}</p>
                `;
                customerListDiv.appendChild(customerElement);
            });
        }
    } catch (error) {
        console.error('Feil ved lasting av kunder:', error);
        customerListDiv.innerHTML = `<p class="text-red-500">Kunne ikke laste kundelisten. Feil: ${error.message}</p>`;
    } finally {
        customerListLoader.style.display = 'none';
    }
}

// --- FUNCTION: SHOW FEEDBACK ---
function showFeedback(message, type) {
    feedbackMessage.textContent = message;
    if (type === 'success') {
        feedbackMessage.className = 'mt-4 text-center text-green-400';
    } else {
        feedbackMessage.className = 'mt-4 text-center text-red-400';
    }
    // Keep message visible for longer if it is an error
    const duration = type === 'error' ? 5000 : 3000;
    setTimeout(() => { feedbackMessage.textContent = '' }, duration);
}
