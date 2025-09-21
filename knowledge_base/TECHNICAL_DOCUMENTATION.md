# Teknisk Dokumentasjon: Kjøkkenet - Admin-app for Produktregistrering

**Forfatter:** Gemini
**Dato:** 24. mai 2024
**Status:** Versjon 1.0 - Fullført

## 1. Introduksjon og Formål

"Kjøkkenet" er en intern web-applikasjon utviklet for Relivery Ombruk. Hovedformålet er å tilby et enkelt og effektivt verktøy for teknikere til å registrere nye produkter i selskapets sentrale database. Applikasjonen er det første steget i en "Kjøkkenet Først"-strategi, som prioriterer utvikling av interne verktøy for å effektivisere driften.

Denne dokumentasjonen gir en teknisk oversikt for utviklere som skal vedlikeholde eller videreutvikle systemet.

## 2. Arkitektur og Teknologi

Applikasjonen er bygget med en bevisst minimalistisk og moderne tilnærming, uten bruk av komplekse frontend-rammeverk. Dette sikrer lav terskel for nye utviklere og enkel vedlikehold.

*   **Frontend (Struktur og Stil):**
    *   **HTML5 (`index.html`):** Definerer den semantiske strukturen for registreringsskjemaet.
    *   **Tailwind CSS:** Et utility-first CSS-rammeverk som brukes for nesten all styling. Klasser legges direkte på HTML-elementene for rask utvikling. Hentes via CDN for enkelhetens skyld.
    *   **CSS (`style.css`):** En minimal fil for globale justeringer som ikke enkelt kan gjøres med Tailwind. For øyeblikket brukes den kun til å style `<legend>`-elementet.

*   **Frontend (Logikk):**
    *   **Vanilla JavaScript (`main.js`):** All klient-side-logikk håndteres her. Vi bruker moderne JavaScript-funksjoner (ES Modules, `async/await`, `const/let`). Filen er koblet til som en modul (`type="module"`) fra `index.html` for å kunne bruke `import`-syntaks.

*   **Backend (Database):**
    *   **Google Firestore:** En NoSQL skydatatabase som brukes til å lagre all produktinformasjon. Vi samhandler med den direkte fra klienten via Firebase Web SDK.

*   **Utviklingsmiljø:**
    *   **Firebase Studio:** En skybasert IDE som tilbyr koding, forhåndsvisning og terminaltilgang i ett.

## 3. Filstruktur

Prosjektet består av følgende kjernefiler:

*   `index.html`: Inneholder alt av HTML-markup for skjemaet og den generelle sidestrukturen.
*   `style.css`: For små, globale CSS-justeringer.
*   `main.js`: Applikasjonens hjerne. Håndterer all interaktivitet og kommunikasjon med databasen.
*   `blueprint.md`: Et levende dokument som beskriver prosjektets overordnede mål, funksjonalitet og planer for videre utvikling.

## 4. Slik Fungerer Applikasjonen (Dataflyt)

Flyten fra brukerinteraksjon til lagret data er som følger:

1.  **Sideinnlasting:** Brukeren åpner `index.html`. Nettleseren laster inn HTML-strukturen, Tailwind CSS fra CDN, og `main.js`.
2.  **Initialisering:** `main.js` initialiserer koblingen mot Firebase-prosjektet ved å bruke konfigurasjonen i `firebaseConfig`-objektet.
3.  **Brukerinteraksjon:** En tekniker fyller ut feltene i produktregistreringsskjemaet.
4.  **Innsending:** Teknikeren klikker på "Registrer produkt i databasen"-knappen.
    *   Dette utløser en `submit`-hendelse på `<form>`-elementet.
5.  **JavaScript-hendelse:** En `event listener` i `main.js` fanger opp denne hendelsen.
    *   `event.preventDefault()` kalles for å forhindre standard nettleseratferd (som er å laste siden på nytt).
6.  **Datainnsamling:** Skriptet henter verdiene fra hvert enkelt input-felt (`<input>`, `<select>`, `<textarea>`) ved hjelp av deres ID.
7.  **Objekt-konstruksjon:** Verdiene struktureres i et JavaScript-objekt (`productData`). Dette objektet er nøye utformet for å matche datamodellen definert i DPP (Digital Product Passport) v1.1, med nestede objekter for `identification`, `status`, og `quality`.
8.  **Database-kall:**
    *   Funksjonen `addDoc()` fra Firebase SDK kalles.
    *   Denne funksjonen sender `productData`-objektet til `products`-samlingen (collection) i Firestore-databasen.
    *   `serverTimestamp()` brukes for å sikre at tidsstemplene blir satt av Firebase-serveren, ikke klienten.
9.  **Tilbakemelding (UI):**
    *   **Suksess:** Hvis `addDoc()` lykkes, vises en grønn suksessmelding til brukeren med det nye dokumentets unike ID. Skjemaet tømmes deretter med `productForm.reset()`.
    *   **Feil:** Hvis kallet feiler, fanges feilen i en `try...catch`-blokk, og en rød feilmelding vises. Mer detaljert informasjon logges til utviklerkonsollen.

## 5. Komme i Gang (for nye utviklere)

1.  **Tilgang:** Sørg for at du har tilgang til dette Firebase-prosjektet (`skifter-dpp-pilot`) og Firebase Studio-miljøet.
2.  **Firebase Konfigurasjon:** Filen `main.js` inneholder et `firebaseConfig`-objekt. Dette er nøkkelen som kobler appen til riktig Firebase-prosjekt. Den er allerede korrekt utfylt og krever ingen endringer med mindre prosjektet flyttes.
3.  **Kjøring og Testing:**
    *   Åpne prosjektet i Firebase Studio.
    *   Forhåndsvisningen ("Preview") til høyre viser applikasjonen live.
    *   Åpne utviklerkonsollen (`Inspect` > `Console`) i forhåndsvisningen for å se logger og feilmeldinger.
    *   Fyll ut skjemaet og send det inn for å teste hele flyten.
    *   Verifiser at dataen dukker opp i **Firestore Database** i Firebase-konsollen.

---
*Dette dokumentet bør holdes oppdatert etter hvert som ny funksjonalitet legges til.*