# Pilar-dokument #11: Markedsplassen – Fra Personlig Eierskap til Sirkulær Handel

**Status:** Utkast
**Versjon:** 1.0

Dette dokumentet definerer det strategiske og tekniske veikartet for Fase 4: Aktivering av Økosystemet. Målet er å bygge en intern markedsplass der digitale produktpass (DPP) ikke bare er en logg over et produkts liv, men en aktiv nøkkel til å handle, bytte eller gjenbruke produktet. Dette er steget som transformerer "Tingenes Allmenning" fra et passivt register til en aktiv, sirkulær økonomi.

---

## Del 1: Konsept og Brukerflyt

Markedsplassen er en ny, sentral arena i systemet. Den muliggjør transaksjoner og interaksjoner mellom brukere, med produktpasset som omdreiningspunkt.

### Brukerreise: Selger (f.eks. "Produsent")

1.  **Navigasjon:** Brukeren navigerer til sin personlige oversikt, "Min Side".
2.  **Valg av Produkt:** I listen over produktpass brukeren eier, vil det være en ny knapp: "Legg ut for salg".
3.  **Publisering:** Ved å klikke på knappen, presenteres brukeren for et enkelt skjema (f.eks. en modal) hvor de kan legge inn:
    *   **Pris:** (f.eks. i NOK, eller "Til Bytte").
    *   **Beskrivelse:** En kort tekst om produktets tilstand, historikk eller bruksmuligheter.
4.  **Bekreftelse:** Når brukeren trykker "Publiser", opprettes en ny "listing" på markedsplassen, og produktpassets status oppdateres for å reflektere at det nå er til salgs.

### Brukerreise: Kjøper (Alle roller)

1.  **Oppdagelse:** En ny hovedside, "Markedsplassen", blir tilgjengelig fra hovedmenyen.
2.  **Utforskning:** På denne siden ser brukeren en oversikt over alle produkter som er tilgjengelige for salg, presentert som "listing-kort".
3.  **Detaljer:** Brukeren kan klikke på et kort for å se mer detaljert informasjon fra produktpasset, samt selgerens beskrivelse og pris.
4.  **Handling:** Kortet vil inneholde informasjon eller en funksjon for å kontakte selgeren (f.eks. vise selgerens e-post). *Direkte transaksjonslogikk er utsatt til en senere versjon.*

## Del 2: Datamodell-utvidelser (Firestore)

For å støtte markedsplassen, må datamodellen utvides.

### Ny Samling: `marketplace_listings`

En ny rot-samling opprettes for å holde alle annonser.

**Struktur for et `listing`-dokument:**

```json
{
  "listingId": "LST_12345ABC", // Auto-generert
  "dppId": "DPP_67890DEF", // Referanse til dokument i products_dpp_registry
  "ownerId": "UID_SELLER456", // UID til selgeren
  "ownerEmail": "seller@example.com", // Denormalisert for enkel visning
  "status": "available", // 'available', 'sold', 'delisted'
  "price": {
    "amount": 499,
    "currency": "NOK"
  },
  "description": "Nesten ny, lite brukt. Perfekt for studenter.",
  "createdTimestamp": "2024-05-25T10:00:00Z",
  // Denormalisert produktinfo for rask lasting av listevisning
  "productInfo": {
    "category": "Elektronikk",
    "manufacturer": "TechCorp",
    "repairScore": 8.2
  }
}
```

### Oppdatering i `products_dpp_registry`

For å unngå at et produkt listes flere ganger og for å holde orden, legges et statusfelt til i hvert DPP-dokument.

**Nytt felt i `products_dpp_registry`-dokumenter:**

*   **`marketplaceStatus` (string):** Kan ha verdier som `'unlisted'`, `'listed'`. Dette gir en klar og effektiv måte å sjekke om et produkt allerede er på markedet.

## Del 3: Nye UI-komponenter

Nye sider og elementer må bygges for å realisere brukerflyten.

1.  **Ny Hovedside (`marketplace.html` & `marketplace.js`):**
    *   En dedikert side som henter alle `listings` med `status: 'available'`.
    *   Viser produktene i et visuelt rutenett eller en liste av kort.
    *   Bør ha enkle filteringsmuligheter (f.eks. etter kategori) i en fremtidig iterasjon.

2.  **Oppdatering av `min-side.html`:**
    *   For hvert produktpass som listes, må det legges til en "Legg ut for salg"-knapp (dersom `marketplaceStatus` er `'unlisted'`).
    *   Hvis et produkt er listet, bør knappen endres til "Administrer annonse" eller "Fjern fra marked".

3.  **"Listing-kort"-komponent:**
    *   En gjenbrukbar UI-komponent som viser den viktigste informasjonen for en annonse:
        *   Produktkategori (f.eks. "Elektronikk").
        *   Produsent.
        *   Pris.
        *   Reparerbarhetsscore (som en visuell indikator).
        *   En "Se Detaljer"-knapp som lenker til en detaljside (eller åpner en modal).

## Del 4: Oppdatering av Sikkerhetsregler (firestore.rules)

Sikkerhetsreglene må utvides for å håndtere den nye samlingen og sikre at kun autoriserte handlinger kan utføres.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // ... eksisterende regler for users og products_dpp_registry ...

    // Regler for Markedsplassen
    match /marketplace_listings/{listingId} {
      // Alle autentiserte brukere kan se annonser.
      allow read: if request.auth != null;

      // En bruker kan KUN opprette en annonse for et produkt de selv eier.
      // Sjekker at ownerId i den nye annonsen er brukerens egen UID.
      // Sjekker at ownerId på det tilhørende produktpasset også er brukerens egen UID.
      allow create: if request.resource.data.ownerId == request.auth.uid
                    && get(/databases/$(database)/documents/products_dpp_registry/$(request.resource.data.dppId)).data.ownerId == request.auth.uid;

      // Kun eieren av annonsen eller en Administrator kan oppdatere eller slette den.
      allow update, delete: if resource.data.ownerId == request.auth.uid
                            || getUserRole() == 'Administrator';
    }
  }
}
```
