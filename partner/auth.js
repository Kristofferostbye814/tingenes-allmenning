document.addEventListener('DOMContentLoaded', () => {

    // --- API Configuration ---
    const API_BASE_URL = "https://europe-west1-skifter-dpp-pilot.cloudfunctions.net/api/v1/logistics";

    // --- GET HTML ELEMENTS ---
    const loginContainer = document.getElementById('login-container');
    const dashboardContainer = document.getElementById('dashboard-container');
    const loginButton = document.getElementById('login-button');
    const logoutButton = document.getElementById('logout-button');
    const loginError = document.getElementById('login-error');
    const apiKeyDisplay = document.getElementById('api-key-display');
    const emailInput = document.getElementById('partner-email');
    const passwordInput = document.getElementById('partner-password');
    const jobsList = document.getElementById('jobs-list');
    const noJobsMessage = document.getElementById('no-jobs-message');

    // Modal elements
    const modal = document.getElementById('update-job-modal');
    const closeModalButton = document.querySelector('.close-button');
    const saveStatusButton = document.getElementById('save-status-button');
    const modalProductName = document.getElementById('modal-product-name');
    const modalJobId = document.getElementById('modal-job-id');
    const modalStatusSelect = document.getElementById('modal-status-select');
    const modalNotes = document.getElementById('modal-notes');

    // --- AUTHENTICATION DATA (Username/password is simulated, API Key is real) ---
    const DUMMY_EMAIL = "logistikk@partner.com";
    const DUMMY_PASSWORD = "passord123";
    const REAL_API_KEY = "tingenes-logistikk-key-987654321"; // This is the real, secret API key

    // --- AUTHENTICATION LOGIC ---
    if (sessionStorage.getItem('partnerLoggedIn') === 'true') { showDashboard(); } else { showLogin(); }
    loginButton.addEventListener('click', () => {
        if (emailInput.value === DUMMY_EMAIL && passwordInput.value === DUMMY_PASSWORD) {
            sessionStorage.setItem('partnerLoggedIn', 'true');
            sessionStorage.setItem('partnerApiKey', REAL_API_KEY);
            showDashboard();
            loginError.style.display = 'none';
        } else {
            loginError.textContent = "Ugyldig e-post eller passord.";
            loginError.style.display = 'block';
        }
    });
    logoutButton.addEventListener('click', () => { 
        sessionStorage.removeItem('partnerLoggedIn'); 
        sessionStorage.removeItem('partnerApiKey');
        showLogin(); 
    });

    // --- UI DISPLAY LOGIC ---
    function showDashboard() {
        loginContainer.style.display = 'none';
        dashboardContainer.style.display = 'block';
        apiKeyDisplay.textContent = sessionStorage.getItem('partnerApiKey') || 'N/A';
        loadPickupJobs();
    }
    function showLogin() { loginContainer.style.display = 'block'; dashboardContainer.style.display = 'none'; }

    // --- DATA & TABLE LOGIC ---
    async function loadPickupJobs() {
        const apiKey = sessionStorage.getItem('partnerApiKey');
        if (!apiKey) {
            noJobsMessage.textContent = "Mangler API-nøkkel. Vennligst logg inn på nytt.";
            noJobsMessage.style.display = 'block';
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/pickup-jobs`, {
                headers: { 'Authorization': `Bearer ${apiKey}` }
            });
            if (response.status === 403) throw new Error("Ugyldig API-nøkkel.");
            if (!response.ok) throw new Error(`Feil ved henting av jobber: ${response.statusText}`);
            
            const { data: jobs } = await response.json();

            if (!jobs || jobs.length === 0) {
                noJobsMessage.style.display = 'block';
                jobsList.innerHTML = '';
                return;
            }
            
            noJobsMessage.style.display = 'none';
            jobsList.innerHTML = ''; 
            jobs.forEach(job => {
                const row = document.createElement('tr');
                row.dataset.jobData = JSON.stringify(job);
                row.innerHTML = `
                    <td>${job.productName}</td>
                    <td>${job.pickupAddress.street || 'N/A'}, ${job.pickupAddress.city || 'N/A'}</td>
                    <td><span class="status-badge status-${job.status}">${translateStatus(job.status)}</span></td>
                    <td><button class="action-button update-btn" data-job-id="${job.jobId}">Oppdater</button></td>
                `;
                jobsList.appendChild(row);
            });
            document.querySelectorAll('.update-btn').forEach(btn => btn.addEventListener('click', openUpdateModal));
        } catch (error) {
            console.error("Kunne ikke laste henteoppdrag:", error);
            noJobsMessage.textContent = `Kunne ikke laste henteoppdrag: ${error.message}`;
            noJobsMessage.style.display = 'block';
            jobsList.innerHTML = '';
        }
    }

    function translateStatus(status) {
        const statuses = { ready_for_pickup: 'Klar for henting', in_transit: 'Under transport', delivered_to_warehouse: 'Levert til lager', cancelled: 'Kansellert' };
        return statuses[status] || status;
    }

    // --- MODAL LOGIC ---
    function openUpdateModal(event) {
        const jobDataString = event.target.closest('tr').dataset.jobData;
        const job = JSON.parse(jobDataString);
        
        if (job) {
            modalProductName.textContent = job.productName;
            modalJobId.value = job.jobId;
            modalStatusSelect.value = 'in_transit'; 
            modalNotes.value = '';
            modal.style.display = 'block';
        }
    }

    closeModalButton.addEventListener('click', () => { modal.style.display = 'none'; });
    window.addEventListener('click', (event) => { if (event.target == modal) { modal.style.display = 'none'; } });

    saveStatusButton.addEventListener('click', async () => {
        const jobId = modalJobId.value;
        const newStatus = modalStatusSelect.value;
        const notes = modalNotes.value;
        const apiKey = sessionStorage.getItem('partnerApiKey');

        if (!apiKey) {
            alert("Mangler API-nøkkel. Kan ikke oppdatere.");
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/pickup-jobs/${jobId}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({ status: newStatus, notes })
            });

            if (response.status === 403) throw new Error("Ugyldig API-nøkkel.");
            if (!response.ok) throw new Error(`API-feil: ${response.statusText}`);
            
            await loadPickupJobs(); 
            modal.style.display = 'none';

        } catch (error) {
            console.error(`Kunne ikke oppdatere jobb ${jobId}:`, error);
            alert(`Kunne ikke oppdatere status: ${error.message}`);
        }
    });
});
