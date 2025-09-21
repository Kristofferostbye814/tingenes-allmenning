# Pilar-dokument #10: Brukerroller, Tilgangskontroll og Sikkerhet

**Status:** Utkast

**Versjon:** 1.0

Dette dokumentet definerer det strategiske og tekniske veikartet for Fase 3. Målet er å transformere det nåværende, åpne enbruker-systemet til en sikker, robust og skalerbar applikasjon for flere brukere. Dette oppnås ved å introdusere Firebase Authentication, rollebasert tilgangskontroll (RBAC) og oppdaterte sikkerhetsregler.

---

## Del 1: Definisjon av Brukerroller

For å sikre en skalerbar og sikker plattform, introduserer vi tre distinkte brukerroller med klart definerte rettigheter. All brukerdata, inkludert roller, vil bli lagret i en ny `users` samling i Firestore.

| Rolle         | Beskrivelse                                                                                             | Rettigheter                                                                                                                                                                                            |
|---------------|---------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Administrator** | Systemansvarlig med full tilgang til alle data og all funksjonalitet på tvers av hele plattformen.     | **Full CRUD:** Kan opprette, lese, oppdatere og slette *alle* digitale produktpass, brukerhistorier og andre dataobjekter. Kan administrere brukerroller.                                                |
| **Produsent**     | En verifisert partner (f.eks. produsent, importør) som kan administrere *sine egne* produkter.          | **Begrenset CRUD:** Kan opprette nye produktpass (blir eier). Kan kun lese, oppdatere og slette produktpass hvor deres `uid` er lagret i `ownerId`-feltet. Kan lese alle brukerhistorier, men ikke redigere dem. |
| **Gjest**         | En uautentisert eller grunnleggende bruker med begrenset, passiv tilgang til offentlig informasjon.     | **Kun Lesetilgang:** Kan se en offentlig, begrenset visning av produktpass (f.eks. uten interne notater eller logger). Kan ikke utføre noen skriveoperasjoner (ingen "Rediger", "Slett", "Opprett").       |

---

## Del 2: Teknisk Implementasjonsplan

Overgangen til en sikker applikasjon krever to kjernemoduler: autentisering og brukeradministrasjon.

1.  **Firebase Authentication:**
    *   **Metode:** Vi vil implementere standard e-post og passord-autentisering. Dette gir en enkel og universell inngangsport for brukerne.
    *   **Bruker-ID (`uid`):** Ved vellykket registrering/pålogging, vil Firebase Authentication tildele en unik `uid` til hver bruker. Denne `uid`-en blir den sentrale nøkkelen for all tilgangskontroll i systemet.

2.  **Firestore `users`-samling:**
    *   **Formål:** Denne samlingen vil fungere som vår "single source of truth" for brukerprofiler og -roller.
    *   **Datamodell:** Hvert dokument i `users` samlingen vil ha brukerens `uid` som dokument-ID.
        ```json
        // /users/{uid}
        {
          "email": "produsent@example.com",
          "displayName": "Eksempel Produsent AS",
          "role": "Produsent", // "Administrator", "Produsent", eller "Gjest"
          "createdAt": "2024-10-27T10:00:00Z"
        }
        ```
    *   **Synkronisering:** Når en bruker registrerer seg, opprettes det automatisk et tilsvarende dokument i `users`-samlingen med standardrollen "Gjest" eller "Produsent" etter en verifiseringsprosess.

---

## Del 3: Justering av Brukergrensesnitt (UI)

For å støtte det nye sikkerhetssystemet, må grensesnittet tilpasses dynamisk basert på brukerens rolle.

1.  **Ny `login.html`-side:**
    *   **Formål:** En dedikert side for pålogging og registrering.
    *   **Innhold:** Skjema for e-post og passord, en "Logg inn"-knapp, og en lenke til en "Registrer ny bruker"-side/modal.

2.  **Rollebasert Visning av UI-elementer:**
    *   **Logikk:** Etter pålogging hentes brukerens rolle fra `users`-samlingen. Denne rollen lagres i klienten (f.eks. i en global JavaScript-variabel eller et state management-objekt).
    *   **Dynamisk Visning:** JavaScript-logikk vil bli brukt til å vise eller skjule nøkkelknapper:
        *   **Administrator:** Ser alle knapper, inkludert "Rediger", "Slett" og "+ Registrer" på alle elementer.
        *   **Produsent:** Ser kun "Rediger" og "Slett" på de produktpassene de eier. Ser "+ Registrer" for å opprette nye pass.
        *   **Gjest (og uautentiserte):** Ser ingen handlingsknapper. All funksjonalitet som krever skrive-tilgang vil være skjult.
    *   **Eksempel:**
        ```javascript
        // Pseudokode for å vise/skjule en knapp
        const userRole = getUserRole(); // Henter rollen
        const editButton = document.getElementById('edit-button');

        if (userRole === 'Administrator' || (userRole === 'Produsent' && isOwner(product))) {
            editButton.style.display = 'block';
        } else {
            editButton.style.display = 'none';
        }
        ```

---

## Del 4: Oppdatering av Sikkerhetsregler (`firestore.rules`)

Dette er den mest kritiske komponenten som garanterer sikkerheten på databasenivå, uavhengig av UI. Våre nåværende åpne regler vil bli erstattet med strenge, rollebaserte regler.

**Hovedprinsipper:**
*   **Default Deny:** Ingen har tilgang med mindre en regel eksplisitt gir dem det.
*   **Validering av `request.auth.uid`:** All tilgangskontroll vil baseres på den autentiserte brukerens `uid`.

**Ny `firestore.rules`-struktur:**

```java
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // Hjelpefunksjon for å hente en brukers rolle fra 'users'-samlingen
    function getUserRole(userId) {
      return get(/databases/$(database)/documents/users/$(userId)).data.role;
    }

    // BRUKERE: Kun admin kan endre roller, brukere kan endre sin egen info
    match /users/{userId} {
      allow read: if request.auth.uid == userId || getUserRole(request.auth.uid) == 'Administrator';
      allow update: if request.auth.uid == userId || getUserRole(request.auth.uid) == 'Administrator';
      allow create, delete: if getUserRole(request.auth.uid) == 'Administrator';
    }

    // PRODUKTPASS: Definerer CRUD-rettigheter basert på eierskap og rolle
    match /products_dpp_registry/{productId} {
      
      // LES: Alle kan lese, men vi stoler på UI for å begrense data for "Gjest"
      allow read: if request.auth != null;

      // OPPRETT: Kun autentiserte brukere kan opprette (blir da eier)
      allow create: if request.auth != null && request.resource.data.ownerId == request.auth.uid;
      
      // OPPDATER/SLETT: Kun eieren av dokumentet ELLER en Administrator kan oppdatere/slette
      allow update, delete: if (resource.data.ownerId == request.auth.uid && getUserRole(request.auth.uid) == 'Produsent') 
                              || getUserRole(request.auth.uid) == 'Administrator';
    }

    // USER STORIES: Admin kan alt, andre kan lese
    match /user_stories/{storyId} {
       allow read: if request.auth != null;
       allow create, update, delete: if getUserRole(request.auth.uid) == 'Administrator';
    }
  }
}
```
