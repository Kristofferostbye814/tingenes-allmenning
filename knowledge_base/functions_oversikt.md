# Functions Oversikt

## `dppApi` (fra kildekode, ikke deployert)

*   **Trigger:** HTTPS-kall (`onRequest`).
*   **Formål:** Fungerer som et API-endepunkt for å hente produktdatapass (DPP) basert på en API-nøkkel. Returnerer data basert på rollene knyttet til nøkkelen.

## `aggregateDppCompliance` (deployert, mangler kildekode)

*   **Trigger:** Database-endring (`document.write` i Firestore).
*   **Formål:** Ukjent, men navnet antyder at den aggregerer en form for "compliance"-data når et dokument endres. Dette må undersøkes nærmere.
