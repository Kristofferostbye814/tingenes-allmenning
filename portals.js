document.addEventListener('DOMContentLoaded', function() {
    const passwordInput = document.getElementById('dev-password');
    const unlockButton = document.getElementById('unlock-button');
    const errorMessage = document.getElementById('error-message');
    const passwordGate = document.getElementById('password-gate');
    const mainContent = document.getElementById('main-content');

    // Sjekk om brukeren allerede er autentisert
    if (sessionStorage.getItem('devAuthenticated') === 'true') {
        passwordGate.style.display = 'none';
        mainContent.style.display = 'block';
    }

    unlockButton.addEventListener('click', async () => {
        const code = passwordInput.value;
        errorMessage.textContent = ''; // Tømmer feilmeldinger

        if (!code) {
            errorMessage.textContent = 'Vennligst skriv inn en kode.';
            return;
        }

        try {
            // Endret URL til det nye, integrerte endepunktet
            const response = await fetch('/api/verify-dev-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ code })
            });

            const data = await response.json();

            if (data.success) {
                sessionStorage.setItem('devAuthenticated', 'true');
                passwordGate.style.display = 'none';
                mainContent.style.display = 'block';
            } else {
                errorMessage.textContent = 'Feil kode. Prøv igjen.';
            }
        } catch (error) {
            console.error('Error during password verification:', error);
            errorMessage.textContent = 'En feil oppstod. Sjekk konsollen for detaljer.';
        }
    });
});
