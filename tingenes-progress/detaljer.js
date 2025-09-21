document.addEventListener('DOMContentLoaded', () => {
    const moduleTitle = document.getElementById('module-title');
    const moduleDescription = document.getElementById('module-description');
    const tasksGjenstarContainer = document.getElementById('tasks-gjenstar');
    const tasksUtfortContainer = document.getElementById('tasks-utfort');

    const params = new URLSearchParams(window.location.search);
    const moduleId = params.get('id');

    // --- ROBUST KOPIERINGSFUNKSJON ---
    function fallbackCopyTextToClipboard(text, buttonElement) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            const successful = document.execCommand('copy');
            if (successful) {
                const originalText = buttonElement.textContent;
                buttonElement.textContent = 'Kopiert!';
                setTimeout(() => {
                    buttonElement.textContent = originalText;
                }, 2000);
            }
        } catch (err) {
            console.error('Fallback: Unable to copy', err);
        }
        document.body.removeChild(textArea);
    }

    function displayProjectDetails(project) {
        document.title = project.navn;
        moduleTitle.textContent = project.navn;
        moduleDescription.textContent = project.brukerhistorie || project.beskrivelse;

        tasksGjenstarContainer.innerHTML = '';
        tasksUtfortContainer.innerHTML = '';

        (project.tasks || []).forEach(task => {
            const taskElement = document.createElement('div');
            taskElement.className = 'task-item';
            taskElement.innerHTML = `<span class="task-title">${task.id}: ${task.tittel}</span><button class="copy-task-btn" data-task-id="${task.id}">Kopier</button>`;
            if (task.status === 'utført') {
                tasksUtfortContainer.appendChild(taskElement);
            } else {
                tasksGjenstarContainer.appendChild(taskElement);
            }
        });
    }

    if (moduleId && window.projectData) {
        const currentProject = window.projectData.find(p => p.id === moduleId);
        if (currentProject) {
            displayProjectDetails(currentProject);

            document.body.addEventListener('click', (event) => {
                if (event.target.classList.contains('copy-task-btn')) {
                    const button = event.target;
                    const taskId = button.dataset.taskId;
                    const task = currentProject.tasks.find(t => t.id === taskId);
                    if (task) {
                        const markdownString = `### Modul: ${currentProject.navn}\n\n**Brukerhistorie:** ${currentProject.brukerhistorie}\n\n---\n\n#### Oppgave: ${task.id} - ${task.tittel}\n\n**Akseptansekriterier:**\n${(task.akseptansekriterier || []).map(ac => `- [ ] ${ac}`).join('\n')}`.trim();
                        fallbackCopyTextToClipboard(markdownString, button);
                    }
                }
            });
        } else {
            moduleTitle.textContent = "Modul ikke funnet";
        }
    } else {
        moduleTitle.textContent = "Modul-ID eller prosjektdata mangler.";
    }
});
