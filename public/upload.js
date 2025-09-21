import { initializeApp } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-app.js";
import { getStorage, ref, uploadBytes } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-storage.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
    authDomain: "skifter-dpp-pilot.firebaseapp.com",
    projectId: "skifter-dpp-pilot",
    storageBucket: "skifter-dpp-pilot.firebasestorage.app",
    messagingSenderId: "981751931588",
    appId: "1:981751931588:web:f2868f83f9f3bfe6155f91"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);

document.getElementById('upload-button').addEventListener('click', () => {
    const fileInput = document.getElementById('file-input');
    const file = fileInput.files[0];

    if (file) {
        const storageRef = ref(storage, 'knowledge_documents/' + file.name);
        uploadBytes(storageRef, file).then((snapshot) => {
            console.log('Uploaded a blob or file!');
            alert('File uploaded successfully!');
        });
    }
});