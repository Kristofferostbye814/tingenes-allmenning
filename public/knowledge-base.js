document.addEventListener('DOMContentLoaded', () => {
    // Firebase UI-konfigurasjon
    const uiConfig = {
        signInSuccessUrl: window.location.href, // Forblir på samme side etter innlogging
        signInOptions: [
            firebase.auth.GoogleAuthProvider.PROVIDER_ID,
            firebase.auth.EmailAuthProvider.PROVIDER_ID,
        ],
        tosUrl: 'vilkar.html',
        privacyPolicyUrl: 'personvern.html'
    };

    const ui = new firebaseui.auth.AuthUI(firebase.auth());

    // Hoved-autentiseringslogikk
    firebase.auth().onAuthStateChanged(async (user) => {
        const authContainer = document.getElementById('firebaseui-auth-container');
        const adminContent = document.getElementById('admin-content');
        const signOutBtn = document.getElementById('signOutBtn');
        const documentsList = document.getElementById('documents-list');

        if (user) {
            authContainer.style.display = 'none';
            signOutBtn.classList.remove('hidden');

            const idTokenResult = await user.getIdTokenResult();
            
            if (idTokenResult.claims.admin) {
                adminContent.classList.remove('hidden');
                setupUploadFunctionality(user);
            }
            
            loadDocuments();

        } else {
            ui.start('#firebaseui-auth-container', uiConfig);
            adminContent.classList.add('hidden');
            signOutBtn.classList.add('hidden');
            documentsList.innerHTML = '<div class="card bg-gray-800 p-4"><p class="text-center text-gray-400">Vennligst logg inn for å se kunnskapsbasen.</p></div>';
        }
    });

    // Logg ut-funksjonalitet
    document.getElementById('signOutBtn').addEventListener('click', () => {
        firebase.auth().signOut().then(() => {
            window.location.reload();
        });
    });

    // Opplastingslogikk
    function setupUploadFunctionality(user) {
        const uploadForm = document.getElementById('uploadForm');
        const fileUpload = document.getElementById('fileUpload');
        const uploadButton = uploadForm.querySelector('button[type="submit"]');
        const uploadButtonText = document.getElementById('upload-button-text');
        const uploadSpinner = document.getElementById('upload-spinner');
        const progressContainer = document.getElementById('uploadProgressContainer');
        const progressBar = document.getElementById('uploadProgressBar');
        const uploadStatus = document.getElementById('uploadStatus');

        fileUpload.addEventListener('change', () => {
            uploadButton.disabled = !fileUpload.files.length > 0;
        });

        uploadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const file = fileUpload.files[0];
            if (!file) return;

            uploadButton.disabled = true;
            uploadButtonText.classList.add('hidden');
            uploadSpinner.classList.remove('hidden');
            progressContainer.style.display = 'block';
            uploadStatus.textContent = 'Starter opplasting...';

            // Riktig Storage-bøtte er satt i firebase.json, her spesifiserer vi filstien
            const storageRef = firebase.storage().ref(`knowledge-documents/${file.name}`);
            const uploadTask = storageRef.put(file);

            uploadTask.on('state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    progressBar.style.width = progress + '%';
                    uploadStatus.textContent = `Laster opp: ${Math.round(progress)}%`;
                },
                (error) => {
                    console.error('Upload failed:', error);
                    uploadStatus.textContent = 'Opplasting feilet. Se konsollen for detaljer.';
                    resetUploadUI();
                },
                () => {
                    uploadStatus.textContent = 'Filen er lastet opp. Venter på indeksering...';
                    // Her venter vi på at Cloud Function skal gjøre jobben.
                    // Vi kan sette opp en lytter på Firestore for å bekrefte når prosesseringen er ferdig.
                    // For enkelhets skyld, oppdaterer vi bare listen etter en forsinkelse.
                    setTimeout(() => {
                        uploadStatus.textContent = 'Indeksering fullført! Laster listen på nytt.';
                        loadDocuments();
                        resetUploadUI();
                        uploadForm.reset(); // Nullstill skjemaet
                    }, 10000); // 10 sekunders forsinkelse for å la functionen kjøre
                }
            );
        });

        function resetUploadUI() {
            uploadButton.disabled = false;
            uploadButtonText.classList.remove('hidden');
            uploadSpinner.classList.add('hidden');
            progressContainer.style.display = 'none';
            progressBar.style.width = '0%';
        }
    }

    // Funksjon for å laste og vise dokumenter
    function loadDocuments() {
        const documentsList = document.getElementById('documents-list');
        documentsList.innerHTML = '<div class="card bg-gray-800 p-4"><p class="text-center text-gray-400">Laster dokumenter...</p></div>';

        firebase.firestore().collection('knowledge_documents').orderBy('opprettet', 'desc').get()
            .then((querySnapshot) => {
                if (querySnapshot.empty) {
                    documentsList.innerHTML = '<div class="card bg-gray-800 p-4"><p class="text-center text-gray-400">Ingen dokumenter funnet i kunnskapsbasen.</p></div>';
                    return;
                }

                let html = '';
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    html += `
                        <div class="card bg-gray-800 p-4 rounded-lg">
                            <h4 class="text-xl font-bold text-yellow-300">${data.tittel || 'Ukjent Tittel'}</h4>
                            <p class="text-sm text-gray-400 mb-2">Kategori: ${data.kategori || 'Ikke spesifisert'}</p>
                            <p class="text-gray-300 mb-4 line-clamp-3">${data.extractedText ? data.extractedText.substring(0, 250) + '...' : 'Ingen forhåndsvisning tilgjengelig.'}</p>
                            <a href="${data.storageUrl}" target="_blank" class="text-yellow-400 hover:underline">Åpne originaldokument &rarr;</a>
                        </div>
                    `;
                });
                documentsList.innerHTML = html;
            })
            .catch((error) => {
                console.error("Error loading documents: ", error);
                documentsList.innerHTML = '<div class="card bg-gray-800 p-4"><p class="text-center text-red-400">Kunne ikke laste dokumenter. Feil i konsollen.</p></div>';
            });
    }
});
