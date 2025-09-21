document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('password-form');
    const passwordInput = document.getElementById('dev-password');
    const errorMessage = document.getElementById('error-message');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = passwordInput.value;
            errorMessage.textContent = '';

            try {
                const response = await fetch('/api/verify-dev-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ password: password }),
                });

                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        window.location.href = "/dev-hub.html";
                    }
                } else {
                    const errorData = await response.json();
                    console.error('Server Error Details:', errorData);
                    errorMessage.textContent = 'Feil tilgangskode. Prøv igjen.';
                }
            } catch (error) {
                console.error('Network or parsing error:', error);
                errorMessage.textContent = 'En uventet feil oppstod.';
            }
        });
    }
});