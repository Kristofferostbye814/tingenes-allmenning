# Pilar-dokument #9: Styringsverktøy - Utvidelse for EU Digitale Produktpass

**Status:** Finalisert

**Versjon:** 1.1

Dette dokumentet beskriver de nødvendige endringene i Styringsverktøyet, datamodellen og styringsfilosofien for å implementere støtte for EUs Digitale Produktpass (DPP). Formålet er å oversette kravene fra "EUs Digitale Produktpass: Forskningsrapport" til en konkret og gjennomførbar plan.

## Del 1: Oversettelse til Funksjonalitet

*   **Ny modul i `styringsverktoy.html`: 'DPP Compliance Status'**
    *   **Beskrivelse:** En ny visuell komponent som gir en sanntidsoversikt over DPP-status for alle produkter.
    *   **Innhold:** Liste over produkter med statusindikator ("Komplett", "Mangler data", "Ikke påkrevd"), navigasjon til produktdetaljer, og filtrering.

*   **Oppdatering av `renderTasks` i `task-engine.html`**
    *   **Beskrivelse:** Oppgavekort må inkludere et nytt felt for "DPP Relevans" for å synliggjøre viktigheten av oppgaven for DPP-etterlevelse.

*   **Utvidelse av 'Kjøkkenet' (`kitchen.html`)**
    *   **Beskrivelse:** Grensesnittet for produktregistrering må utvides for å samle inn DPP-spesifikke data.
    *   **Endringer:**
        *   Nye input-felter for alle datakrav listet i Del 2.
        *   Logikk for å håndtere **Unik Produktidentifikator (UID)**: Systemet må kunne motta en eksisterende UID eller generere en ny, unik ID basert på en definert standard.
        *   **QR-kode generering:** Etter at et produktpass er opprettet og har en UID, skal systemet generere en QR-kode (som en data-URL eller bildefil) som kan lagres og brukes for fysisk merking av produktet. Denne skal peke til en offentlig tilgjengelig portal hvor DPP-dataen kan vises.

## Del 2: Datamodellering i Firestore

*   **Ny samling: `products_dpp_data`**
    *   **Formål:** Dedikert samling for all DPP-informasjon.
    *   **Struktur:** Dokument-ID vil være produktets unike ID (samme som i `products`-samlingen).
    *   **Felter:**
        *   `product_identification`: `map`
        *   `materials`: `map`
        *   `sustainability_performance`: `map`
        *   `circularity`: `map`
        *   `supply_chain_compliance`: `map`
        *   `metadata`: `map`

*   **Nye felter i `user_stories`**
    *   `dpp_compliance_impact`: `number` (Score 1-10 som kvantifiserer oppgavens bidrag til DPP).

*   **Oppdatering av `products` samlingen (konsolidering)**
    *   **Endring:** For å unngå dataredundans, fjernes det tidligere foreslåtte `dpp_status`-feltet fra `products`-samlingen. Status vil nå leses direkte fra `products_dpp_data.metadata.dpp_status`.

## Del 3: Justering av Styringsfilosofi

*   **Utfordring:** WSJF-modellen kan nedprioritere kritiske, men ikke-inntektsbringende compliance-oppgaver.
*   **Løsning:** Introdusere en **"Compliance Multiplier"** i `engineGenerateTasksNow`-algoritmen.

## Del 4: Faseinndeling av Implementering

*   **Fase 1: Relivery Pilot (Elektronikk Fokus)**
    *   **Mål:** Etablere en "Minimum Viable DPP" for elektronikkprodukter.
    *   **Prioriterte Funksjoner:** Datamodell i Firestore, utvidelse av "Kjøkkenet", intern visning av DPP-data, og datainnsamling for `dpp_compliance_impact`.

*   **Fase 2: Full Compliance & Automatisering (Post-Pilot)**
    *   Implementere offentlig portal, aktivere `Compliance Multiplier`, og utvikle API-er for automatisering.

## Del 5: Teknisk Strategi for Datainnsamling (Hvordan vi bygger)

Denne delen formaliserer den tekniske arkitekturen inspirert av markedsledende applikasjoner som Google Lens og Pinterest.

### 1. OCR for Produktetiketter ("Automatisk utfylling")

**Mål:** Konvertere et bilde av en produktetikett til strukturert data i `products_dpp_data`.

**Teknisk Flyt:**
1.  **Frontend (`kitchen.js`):** Bruker fanger et bilde.
2.  **API-kall:** Bildet sendes til Google Cloud Vision API (spesifikt `TEXT_DETECTION`).
3.  **Backend (Post-processing i `kitchen.js`):** Vi mottar rå tekst fra API-et. Vår egen kode må deretter:
    *   **Bruke Regulære Uttrykk (Regex):** Leter etter mønstre som serienumre (f.eks. `S/N: [A-Z0-9]+`).
    *   **Nøkkelord-matching:** Finner nøkkelord som "Modell:", "Brand:", "Manufacturer:" for å identifisere hvilken data som tilhører hvilket felt.
    *   **Validering:** Implementerer enkel logikk for å verifisere funnet data.
4.  **Resultat:** De relevante input-feltene i "Kjøkkenet" blir automatisk fylt ut, og reduserer manuell tasting for operatøren.

**Strategisk Innsikt:** Verdien ligger ikke i selve OCR-teknologien (som vi kjøper fra Google), men i vår evne til å **strukturere den returnerte rådataen**, akkurat som en bank-app finner KID- og kontonummer i en faktura.

### 2. Visuelt Søk for Komponenter ("Tinder for Deler")

**Mål:** La en bruker ta et bilde av en gjenstand (f.eks. en skrue) og finne identiske eller lignende gjenstander i vår database.

**Nøkkelkonsept: Vector Embeddings & ANN Search**
Vi bygger ikke denne komplekse infrastrukturen selv. Vi bruker **Google Vision Product Search** som en tjeneste.

**Arkitektur: Indeksering (Når en ny gjenstand legges til)**
1.  **Brukergrensesnitt (`kitchen.html`):** En operatør laster opp et referansebilde for en ny, unik gjenstand (f.eks. "Treskrue 4.2x55mm, Torx").
2.  **Cloud Function (`onItemCreate`):**
    *   Bildet lastes opp til Cloud Storage.
    *   Funksjonen kaller Google Vision API for å **generere en Vector Embedding** (et matematisk "fingeravtrykk" av bildet).
    *   Funksjonen legger til gjenstanden i vårt **"Product Set"** hos Google. Google lagrer embeddingen i sin optimaliserte Vector Database, klar for søk.

**Arkitektur: Søk (Når en bruker vil identifisere en gjenstand)**
1.  **Brukergrensesnitt (`kitchen.html`):** Brukeren tar et bilde av en ukjent gjenstand.
2.  **Cloud Function (`findSimilarItems`):**
    *   Funksjonen kaller Google Vision API med det nye bildet.
    *   Google genererer en embedding for dette bildet "on-the-fly".
    *   Google utfører en **Approximate Nearest Neighbor (ANN) Search** for å lynraskt finne de mest visuelt like bildene (og deres ID-er) i vårt Product Set.
3.  **Resultat:** Funksjonen returnerer en liste over de mest sannsynlige treffene, som vi presenterer for brukeren.

**Strategisk Innsikt:** Vi får tilgang til den samme verdensklasse-teknologien som driver Google Lens og Pinterest Lens uten å måtte bygge og vedlikeholde den ekstremt komplekse underliggende infrastrukturen. Vår jobb blir å bygge opp en rik og velorganisert database av referansebilder.