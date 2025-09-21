
import { firebaseConfig } from './firebase-config.js';
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();
const auth = firebase.auth();

document.addEventListener('DOMContentLoaded', () => {
    const showUploadFormBtn = document.getElementById('showUploadFormBtn');
    const uploadForm = document.getElementById('uploadForm');
    const documentsList = document.getElementById('documents-list');

    auth.onAuthStateChanged(user => {
        if (user) {
            showUploadFormBtn.classList.remove('hidden');
        } else {
            showUploadFormBtn.classList.add('hidden');
            uploadForm.classList.add('hidden');
        }
    });

    showUploadFormBtn.addEventListener('click', () => {
        uploadForm.classList.toggle('hidden');
    });

    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('docTitle').value;
        const category = document.getElementById('docCategory').value;
        const file = document.getElementById('fileUpload').files[0];

        // Hent GRC-data fra de nye feltene
        const isAuthoritative = document.getElementById('isAuthoritative').checked;
        const revisionDateValue = document.getElementById('revisionDate').value;
        const reviewIntervalMonths = parseInt(document.getElementById('reviewInterval').value, 10);

        if (!file || !title || !category || !revisionDateValue || !reviewIntervalMonths) {
            alert('Vennligst fyll ut alle felter, inkludert GRC-data.');
            return;
        }

        // Konverter revisjonsdato til et Firebase Timestamp
        const revisionDate = firebase.firestore.Timestamp.fromDate(new Date(revisionDateValue));

        // Beregn neste revisjonsdato basert på intervallet
        const nextReviewDate = new Date(revisionDateValue);
        nextReviewDate.setMonth(nextReviewDate.getMonth() + reviewIntervalMonths);
        const nextReviewTimestamp = firebase.firestore.Timestamp.fromDate(nextReviewDate);

        const user = firebase.auth().currentUser;
        if (!user) {
            alert('Du må være logget inn for å laste opp.');
            return;
        }

        const filePath = `knowledge_documents/${Date.now()}_${file.name}`;
        const storageRef = storage.ref(filePath);
        const uploadTask = storageRef.put(file);

        document.getElementById('uploadProgress').style.display = 'block';

        uploadTask.on('state_changed', (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            document.querySelector('#uploadProgress .progress').style.width = progress + '%';
        }, (error) => {
            console.error('Opplastingsfeil:', error);
            alert('En feil oppstod under opplasting.');
            document.getElementById('uploadProgress').style.display = 'none';
        }, async () => {
            const downloadURL = await uploadTask.snapshot.ref.getDownloadURL();
            
            // Lagre dokumentet i Firestore med all ny metadata
            await db.collection('knowledge_documents').add({
                title: title,
                category: category,
                downloadURL: downloadURL,
                filePath: filePath,
                uploadedAt: firebase.firestore.FieldValue.serverTimestamp(),
                
                // Nye GRC-felter
                is_authoritative: isAuthoritative,
                revision_date: revisionDate,
                mandatory_review_interval_months: reviewIntervalMonths,
                next_review_date: nextReviewTimestamp,
                
                // Initielle status-felter for backend
                status: "Prosesseres",
                is_indexed: false,
                extracted_text: null,
                ingest_log: "Fil mottatt og venter på ETL-prosessering."
            });

            document.getElementById('uploadProgress').style.display = 'none';
            uploadForm.reset();
            fetchDocuments(); // Refresh the list
        });
    });

    async function fetchDocuments() {
        const snapshot = await db.collection('knowledge_documents').orderBy('uploadedAt', 'desc').get();
        let html = '';
        snapshot.forEach(doc => {
            const data = doc.data();
            html += `
                <div class="bg-gray-800 p-4 rounded-lg">
                    <h4 class="text-lg font-bold text-white">${data.title}</h4>
                    <p class="text-sm text-gray-400">Kategori: ${data.category}</p>
                    <p class="text-sm text-gray-500">Status: ${data.status}</p>
                    <a href="${data.downloadURL}" target="_blank" class="text-blue-400 hover:underline">Last ned</a>
                </div>
            `;
        });
        documentsList.innerHTML = html;
    }

    fetchDocuments();
});
