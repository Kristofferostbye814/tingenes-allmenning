document.addEventListener('DOMContentLoaded', () => {
    const statusContainer = document.getElementById('status-container');

    async function fetchStatusData() {
        try {
            const response = await fetch('project-status.json');
            const projects = await response.json();
            renderStatusCards(projects);
        } catch (error) {
            statusContainer.innerHTML = '<p>Kunne ikke laste statusinformasjon.</p>';
        }
    }

    function renderStatusCards(projects) {
        statusContainer.innerHTML = '';
        projects.forEach(project => {
            const card = document.createElement('div');
            card.className = 'status-card';
            const statusClass = `status-${project.status_kode}`;

            card.innerHTML = `
                <h3>${project.navn}</h3>
                <p>${project.beskrivelse}</p>
                <div class="status-indicator ${statusClass}">
                    ${project.status}
                </div>
                <a href="modul-detaljer.html?id=${project.id}" class="details-button">Se detaljer</a>
            `;
            statusContainer.appendChild(card);
        });
    }

    fetchStatusData();
});