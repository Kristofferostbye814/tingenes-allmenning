# Blueprint: Digital Product Passport (DPP) System

## 1. Formål og Visjon

Dette dokumentet beskriver arkitekturen og funksjonaliteten til Digital Product Passport (DPP)-systemet. Applikasjonens kjerneformål er å tilby **Radikal Transparens** i en Leie-til-eie-forretningsmodell for brukte produkter.

Ved å gi kundene fullt, verifiserbart innsyn i et produkts historikk og tilstand, transformerer vi en juridisk risiko (opplysningsplikt) til et konkurransefortrinn og bygger tillit hos brukerne.

---

## 2. Implementert Design og Arkitektur

### 2.1. Visuell Identitet og Designsystem

Applikasjonen benytter en enhetlig og moderne visuell stil på tvers av alle sider, definert av `public/styringsverktoy.css` og supplert med Tailwind CSS.

*   **Tema:** Mørkt, teknisk og premium.
*   **Fargepalett:**
    *   **Bakgrunn:** `bg-gray-900` (dyp grå).
    *   **Kort/Seksjoner:** `bg-gray-800` (middels grå).
    *   **Hovedaksent:** `text-yellow-300` / `bg-yellow-500` (en levende gul/amber).
    *   **Suksess:** Grønne toner (`bg-green-900/50`, `text-green-300`).
    *   **Feil/Varsel:** Røde og gule toner (`text-red-400`, `text-yellow-400`).
    *   **Tekst:** `text-gray-200` og `text-white` for høy lesbarhet.
*   **Komponenter:**
    *   **Kort (`.card`):** Standardisert kontainer for innhold med avrundede hjørner og skygge for å skape dybde.
    *   **Knapper:** Tydelige handlingsknapper med hover-effekter, overganger og deaktiverte tilstander (`disabled:`).
*   **Layout:** Responsive grid-systemer som tilpasser seg skjermstørrelser fra mobil til desktop.

### 2.2. Frontend Applikasjoner

**1. DPP Viewer (`public/dpp_viewer.html` & `.js`)**
Dette er den kunde-vendte siden som viser produktpasset for ett spesifikt produkt.

*   **Datainnhenting:** Henter produktdata basert på en `id` i URL-en (f.eks. `?id=PRODUKT_ID`). For øyeblikket brukes *mock-data* for demonstrasjonsformål.
*   **Innhold:** Viser produktidentifikasjon, sirkularitetsdata (reparerbarhet, karbonavtrykk) og leiemodell/pris.
*   **Juridisk Skjold (Akseptflyt):**
    *   **Dynamisk Sjekkliste:** Genererer en liste med avkrysningsbokser basert på produktets registrerte avvik (`condition_deviations`).
    *   **Ansvars-sjekkboks:** Inkluderer en obligatorisk avkrysningsboks der kunden bekrefter ansvar for logistikk, skader og forsikring.
    *   **Betinget Aktivering:** Hovedknappen ("Start Leieavtalen") er deaktivert inntil **alle** avviks-boksene og ansvars-boksen er huket av.
    *   **Bekreftelse:** Når brukeren klikker på den aktiverte knappen, vises en suksessmelding som bekrefter at avtalen er inngått.

**2. Intern Kunnskapsbase (`public/knowledge-base.html` & `.js`)**
En intern portal for å sentralisere og administrere kunnskapsdokumenter.

*   **Tilgangskontroll:** Siden er beskyttet med Firebase Authentication. Kun brukere med et egendefinert `admin: true` claim i sitt autentiseringstoken kan se og bruke opplastingsfunksjonaliteten.
*   **Autentisering:** Bruker FirebaseUI for en enkel innloggingsopplevelse (Google, E-post/Passord).
*   **Dokumentopplasting:** Et skjema, kun synlig for administratorer, lar brukeren laste opp en fil og legge ved metadata:
    *   Tittel, Kategori, Autoritativ status, Revisjonsdato, Lærdom fra friksjon, Git Commit ID.
*   **Lagring:**
    1.  Filen lastes opp til **Cloud Storage** i en dedikert, sikret mappe (`knowledge_documents/`).
    2.  Metadata sammen med nedlastings-URL-en lagres som et nytt dokument i **Firestore**-samlingen `knowledge_documents`.
*   **Visning:** En liste over alle opplastede dokumenter hentes fra Firestore og vises for innloggede brukere.

### 2.3. Backend og Sikkerhet (Firebase)

*   **Firestore (`firestore.rules`):**
    *   `products_dpp`: Offentlig lesbar. Fremtidige regler vil begrense skriving til autoriserte systemer.
    *   `knowledge_documents`: Lesbar for alle innloggede brukere, men kan kun skrives til av brukere med `admin: true` claim.
*   **Cloud Storage (`storage.rules`):**
    *   Filer under `knowledge_documents/` er offentlig lesbare (via URL).
    *   Skrivetilgang er begrenset til administratorer, og filstørrelsen er begrenset til under 5MB for å forhindre misbruk.

---

## 3. Plan for Inneværende Direktiv (KB-001: Sync Engine)

*   **Mål:** Implementere en automatisert kunnskaps-pipeline (Sync Engine) for å indeksere dokumenter og holde systemets "institusjonelle minne" (SSOT) kontinuerlig oppdatert.
*   **Status:** **Påbegynt.**
*   **Implementeringssteg:**
    1.  **Storage:** Opprette og konfigurere en ny, sikker bøtte i Firebase Storage for kunnskapsdokumenter.
    2.  **Cloud Function:** Utvikle en Cloud Function som automatisk trigges ved opplasting av nye dokumenter.
    3.  **ETL-prosess:** Implementere logikk i funksjonen for å ekstrahere tekst (PDF, Markdown), transformere det til et strukturert format, og laste det inn i en ny Firestore-samling (`knowledge_documents`).
    4.  **Datamodell:** Definere og opprette `knowledge_documents`-samlingen i Firestore med påkrevde felter (`tittel`, `beskrivelse`, `kategori`, `storageUrl`, `extractedText`).
    5.  **Sikkerhetsregler:** Oppdatere `firestore.rules` for å sikre at kun administratorer kan skrive til den nye samlingen.
    6.  **Kunnskapsbunt:** Etablere en prosess som slår sammen all `extractedText` til én enkelt fil (`gemini_knowledge_bundle.txt`) for AI-konsumering.
    7.  **Frontend:** Oppdatere UI i `knowledge-base.html` for å støtte den nye opplastingsflyten.
    8.  **Verifisering:** Teste hele flyten fra opplasting til indeksering og verifisere at alle DoD-kriterier er møtt.
