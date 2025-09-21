document.addEventListener('DOMContentLoaded', function () {
    const auth = firebase.auth();
    const functions = firebase.functions();

    const userGreeting = document.getElementById('user-greeting');
    const authGate = document.getElementById('auth-gate');
    const userContent = document.getElementById('user-content');
    const rentalsList = document.getElementById('rentals-list');
    const paymentsList = document.getElementById('payments-list');
    const returnStatus = document.getElementById('return-status');

    auth.onAuthStateChanged(async (user) => {
        if (user) {
            console.log("Bruker er logget inn:", user.uid);
            userGreeting.textContent = `Velkommen, ${user.displayName || user.email}!`;
            authGate.style.display = 'none';
            userContent.style.display = 'block';

            await fetchUserRentals(user.uid);
            await fetchUserPayments(user.uid);

        } else {
            console.log("Bruker er ikke logget inn.");
            userGreeting.textContent = 'Velkommen!';
            authGate.style.display = 'block';
            userContent.style.display = 'none';
        }
    });

    async function fetchUserRentals(uid) {
        rentalsList.innerHTML = '<p>Laster dine leieforhold...</p>';
        try {
            const getUserRentals = functions.httpsCallable('getUserRentals');
            const result = await getUserRentals({ uid: uid });

            if (result.data && result.data.length > 0) {
                rentalsList.innerHTML = '';
                // Sorterer data på klienten
                result.data.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

                result.data.forEach(rental => {
                    const startDate = new Date(rental.startDate).toLocaleDateString('no-NO');
                    const rentalElement = document.createElement('div');
                    rentalElement.className = 'list-item';
                    rentalElement.innerHTML = `
                        <p><strong>Produkt:</strong> ${rental.productName || rental.productId}</p>
                        <p><strong>Startdato:</strong> ${startDate}</p>
                        <button class="btn-return" data-rental-id="${rental.id}">Start Retur</button>
                    `;
                    rentalsList.appendChild(rentalElement);
                });

                document.querySelectorAll('.btn-return').forEach(button => {
                    button.addEventListener('click', initiateReturn);
                });

            } else {
                rentalsList.innerHTML = '<p>Du har ingen aktive leieforhold.</p>';
            }
        } catch (error) {
            console.error("Feil ved henting av leieforhold:", error);
            rentalsList.innerHTML = '<p class="error">Kunne ikke laste dine leieforhold. Prøv igjen senere.</p>';
        }
    }

    async function fetchUserPayments(uid) {
        paymentsList.innerHTML = '<p>Laster din betalingshistorikk...</p>';
        try {
            const getUserPaymentHistory = functions.httpsCallable('getUserPaymentHistory');
            const result = await getUserPaymentHistory({ uid: uid });

            if (result.data && result.data.length > 0) {
                paymentsList.innerHTML = '';
                // Sorterer data på klienten
                result.data.sort((a, b) => new Date(b.date) - new Date(a.date));

                result.data.forEach(payment => {
                    const paymentDate = new Date(payment.date).toLocaleDateString('no-NO');
                    const paymentElement = document.createElement('div');
                    paymentElement.className = 'list-item';
                    paymentElement.innerHTML = `
                        <p><strong>Dato:</strong> ${paymentDate}</p>
                        <p><strong>Beløp:</strong> ${payment.amount} ${payment.currency ? payment.currency.toUpperCase() : ''}</p>
                        <p><strong>Produkt-ID:</strong> ${payment.productId || 'N/A'}</p>
                    `;
                    paymentsList.appendChild(paymentElement);
                });
            } else {
                paymentsList.innerHTML = '<p>Du har ingen betalingshistorikk.</p>';
            }
        } catch (error) {
            console.error("Feil ved henting av betalingshistorikk:", error);
            paymentsList.innerHTML = '<p class="error">Kunne ikke laste din betalingshistorikk. Prøv igjen senere.</p>';
        }
    }

    async function initiateReturn(event) {
        const rentalId = event.target.dataset.rentalId;
        console.log(`Starter retur for leieforhold: ${rentalId}`);
        returnStatus.textContent = `Behandler retur for ${rentalId}...`;
        returnStatus.className = 'status-info';

        try {
            setTimeout(() => {
                 returnStatus.textContent = `Returprosess for ${rentalId} er simulert. Funksjonalitet kommer.`;
                 returnStatus.className = 'status-success';
            }, 1500);

        } catch (error) {
            console.error('Feil under returprosess:', error);
            returnStatus.textContent = 'En feil oppstod under retur. Prøv igjen.';
            returnStatus.className = 'status-error';
        }
    }
});
