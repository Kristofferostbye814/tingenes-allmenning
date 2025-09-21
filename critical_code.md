# Kritiske Tekniske Lærdommer og Implementeringer

Denne filen fungerer som et permanent, institusjonelt minne for kritiske tekniske valg, feilsøkingsprosesser og arkitektoniske løsninger i "Tingenes Allmenning"-prosjektet.

---

### Lærdom 1: Deployeringsfeil og Feilsøking i Cloud Functions

**Problem:** Under den innledende deployeringen av backend-funksjoner (`firebase deploy --only functions`) feilet prosessen gjentatte ganger med generiske feilmeldinger.

**Analyse:**
1.  **Rotårsak:** Feilen skyldtes at **App Engine-applikasjonen ikke var aktivert** for Firebase-prosjektet. Cloud Functions er avhengig av App Engine for å bygge og kjøre funksjonene.
2.  **Feilsøking:** Den avgjørende innsikten kom fra en grundig analyse av **Cloud Build-loggene**. Disse loggene, tilgjengelig via en lenke i Firebase CLI-outputen, ga detaljerte feilmeldinger som ikke var synlige i terminalen. Loggene viste spesifikt at bygg-prosessen feilet på grunn av manglende App Engine-infrastruktur.

**Løsning:** Aktivere App Engine for prosjektet via Google Cloud-konsollen. Dette løste umiddelbart deployeringsproblemet.

**Permanent Lærdom:** Ved deployeringsfeil for Cloud Functions, er standardterminal-output ofte utilstrekkelig. Det er **obligatorisk** å følge lenken til Cloud Build-loggene for å finne den faktiske rotårsaken.

---

### Lærdom 2: Firebase SDK v8 vs. v9 Kompatibilitet

**Problem:** Applikasjonen opplevde runtime-feil fordi ulike deler av koden brukte inkompatible versjoner av Firebase SDK. Noen filer brukte den nye, modulære v9-syntaksen (`import { getFirestore } from 'firebase/firestore'`), mens HTML-filene lastet inn de eldre, navnebaserte v8-skriptene (`<script src=".../firebase-app.js">`).

**Analyse:** Firebase v9 introduserte en tre-ristbar, modulær arkitektur som er fundamentalt annerledes enn den globale navnerom-tilnærmingen i v8 (`firebase.firestore()`). Man kan ikke blande disse to paradigmene uten videre.

**Løsning:** For å sikre stabilitet og unngå en fullstendig refaktorering av all eksisterende kode, ble det besluttet å **standardisere på v8-syntaksen ved hjelp av kompatibilitetsbibliotekene (compat)**. Alle v9 `import`-setninger ble fjernet, og koden ble skrevet om til å bruke den globale `firebase`-objektet som initialiseres av skriptene i HTML-filene.

**Permanent Lærdom:** I et prosjekt med flere JavaScript-filer, må man ha en streng og enhetlig strategi for SDK-versjonering. Vedlikehold av eksisterende kodebaser kan kreve bruk av `compat`-biblioteker for en gradvis overgang, men for all ny utvikling bør v9 (eller nyere) modulær syntaks foretrekkes.

---

### Lærdom 3: Konfigurasjon av Firebase Hosting

**Problem:** Etter en vellykket deployering viste Hosting-URLen en standard "Firebase Hosting setup complete"-side i stedet for prosjektets `index.html`.

**Analyse:** Firebase CLI trenger å vite hvilken mappe som inneholder de statiske filene som skal publiseres. Denne konfigurasjonen ligger i `firebase.json`.

**Løsning:** Filen `firebase.json` ble inspisert. Det ble bekreftet at `hosting`-objektet måtte inneholde nøkkelen `"public": "public"`. Dette forteller Firebase at mappen som heter `public/` i prosjektets rot er den som skal deployes til webhotellets rot.

```json
{
  "hosting": {
    "public": "public",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ]
  }
}
```

**Permanent Lærdom:** `firebase.json` er den definitive SSOT for deployeringskonfigurasjon. En korrekt `"public"`-verdi er den mest kritiske enkeltkonfigurasjonen for at Firebase Hosting skal fungere som forventet.
