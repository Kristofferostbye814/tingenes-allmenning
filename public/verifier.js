document.addEventListener('DOMContentLoaded', () => {
  if (firebase.apps.length === 0) {
      firebase.initializeApp(firebaseConfig);
  }

  const runCheckButton = document.getElementById('runCheck');
  const output = document.getElementById('output');

  runCheckButton.addEventListener('click', async () => {
      output.textContent = "⏳ Verifiserer...";

      try {
          const functions = firebase.functions('eu');
          const runValidation = functions.httpsCallable('runEnvironmentValidation');
          const result = await runValidation();
          output.textContent = JSON.stringify(result.data, null, 2);
      } catch (error) {
          console.error("Error calling Cloud Function:", error);
          output.textContent = "❌ Feil under verifisering:\n" + error.message;
      }
  });
});