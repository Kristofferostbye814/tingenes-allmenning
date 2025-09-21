import { app } from './firebase-init.js';
import { getAuth, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs, orderBy } from 'https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js';

const auth = getAuth(app);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    const loader = document.getElementById('loader');
    const mainContent = document.getElementById('main-content');
    const userProfile = document.getElementById('user-profile');
    const rentalsContainer = document.getElementById('rentals-container');

    onAuthStateChanged(auth, user => {
        if (user) {
            // Bruker er logget inn
            mainContent.classList.remove('hidden');
            loader.style.display = 'flex'; // Vis laster mens data hentes
            
            updateAuthUI(user);
            loadUserRentals(user.uid);

        } else {
            // Bruker er ikke logget inn, omdiriger
            window.location.href = '/kundeportal.html';
        }
    });
});

function updateAuthUI(user) {
    const authSection = document.getElementById('auth-section');
    const userDisplayName = document.getElementById('user-display-name');

    userDisplayName.textContent = user.displayName || user.email;
    authSection.innerHTML = `
        <button id="logout-button" class="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">
            Logg ut
        </button>
    `;
    document.getElementById('logout-button').addEventListener('click', () => {
        signOut(auth).catch(error => console.error('Utlogging feilet', error));
    });
}

async function loadUserRentals(userId) {
    const loader = document.getElementById('loader');
    const userProfile = document.getElementById('user-profile');
    const rentalsContainer = document.getElementById('rentals-container');
    
    try {
        const rentalsRef = collection(db, 'rentals');
        const q = query(rentalsRef, where('userId', '==', userId), orderBy('startTime', 'desc'));
        const querySnapshot = await getDocs(q);

        const allRentals = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        const activeRentals = allRentals.filter(r => r.status === 'active');
        const previousRentals = allRentals.filter(r => r.status !== 'active');

        renderRentalList('active-rentals-list', 'no-active-rentals', activeRentals);
        renderRentalList('previous-rentals-list', 'no-previous-rentals', previousRentals);

        // Skjul laster og vis innhold
        loader.style.display = 'none';
        userProfile.classList.remove('hidden');
        rentalsContainer.classList.remove('hidden');

    } catch (error) {
        console.error("Feil ved lasting av leieforhold: ", error);
        loader.innerHTML = '<p class="text-red-500">Kunne ikke laste dine data. Prøv å laste siden på nytt.</p>';
    }
}

function renderRentalList(listId, emptyMessageId, rentals) {
    const listContainer = document.getElementById(listId);
    const emptyMessage = document.getElementById(emptyMessageId);

    listContainer.innerHTML = ''; // Tøm container

    if (rentals.length === 0) {
        emptyMessage.classList.remove('hidden');
        return;
    }

    emptyMessage.classList.add('hidden');
    rentals.forEach(rental => {
        const card = createRentalCard(rental);
        listContainer.appendChild(card);
    });
}

function createRentalCard(rental) {
    const card = document.createElement('div');
    card.className = 'bg-gray-800 rounded-lg shadow-lg p-5 flex flex-col justify-between transition-transform transform hover:scale-105';

    const startTime = rental.startTime?.toDate ? rental.startTime.toDate().toLocaleString('nb-NO') : 'Ukjent dato';
    const statusText = rental.status === 'active' ? 'Aktiv' : 'Avsluttet';
    const statusColor = rental.status === 'active' ? 'text-green-400' : 'text-gray-400';

    card.innerHTML = `
        <div>
            <img src="${rental.productImageUrl || 'https://via.placeholder.com/300'}" alt="${rental.productName}" class="rounded-md mb-4 w-full h-48 object-cover">
            <h3 class="text-xl font-bold text-white mb-2">${rental.productName || 'Ukjent produkt'}</h3>
            <p class="text-gray-400 text-sm">Startet: ${startTime}</p>
        </div>
        <div class="mt-4 flex justify-between items-center">
            <span class="font-semibold ${statusColor} text-lg">${statusText}</span>
            <a href="/public/dpp_viewer.html?id=${rental.productId}" class="text-blue-400 hover:text-blue-300 font-semibold">Se produktpass &rarr;</a>
        </div>
    `;
    return card;
}
