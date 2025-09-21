# Tingenes AS - Logistikk-API v1 Dokumentasjon

## Oversikt

Dette dokumentet definerer v1 av Logistikk-API-et for Tingenes AS. Formålet er å la autoriserte logistikkpartnere samhandle med plattformen for å håndtere henting og transport av returnerte produkter.

API-et vil bli implementert ved hjelp av Google Cloud Functions og sikret med API-nøkler eller OAuth 2.0.

**Base URL**: `https://[region]-[project-id].cloudfunctions.net/api/v1/logistics`

---

## Endepunkter

### 1. Hent liste over henteoppdrag

Dette endepunktet henter en liste over alle produkter som har blitt returnert av kunder og er klare for å bli hentet.

- **Metode**: `GET`
- **Endepunkt**: `/pickup-jobs`
- **Autentisering**: Krever gyldig API-nøkkel i header (`X-API-Key`).

**Suksessrespons (200 OK)**:
```json
{
  "data": [
    {
      "jobId": "job-12345",
      "rentalId": "rental-abcde",
      "productId": "prod-fghij",
      "productName": "Høytrykkspyler K5",
      "status": "ready_for_pickup",
      "pickupAddress": {
        "street": "Eksempelveien 1",
        "city": "Oslo",
        "zip": "0123"
      },
      "customerName": "Ola Nordmann",
      "customerPhone": "+4799887766"
    },
    {
      "jobId": "job-67890",
      "rentalId": "rental-klmno",
      "productId": "prod-pqrst",
      "productName": "Verktøysett Pro",
      "status": "ready_for_pickup",
      "pickupAddress": {
        "street": "Testgata 123",
        "city": "Bergen",
        "zip": "5000"
      },
      "customerName": "Kari Nordmann",
      "customerPhone": "+4711223344"
    }
  ]
}
```

### 2. Oppdater status på et henteoppdrag

Lar logistikkpartneren oppdatere statusen for et spesifikt henteoppdrag.

- **Metode**: `PATCH`
- **Endepunkt**: `/pickup-jobs/{jobId}/status`
- **Autentisering**: Krever gyldig API-nøkkel.

**Request Body**:
```json
{
  "status": "in_transit", // Gyldige statuser: 'in_transit', 'delivered_to_warehouse', 'cancelled'
  "notes": "Produktet er hentet og på vei til lageret."
}
```

**Suksessrespons (200 OK)**:
```json
{
  "message": "Status for jobb jobId-12345 ble oppdatert til in_transit.",
  "updatedJob": {
      "jobId": "job-12345",
      "status": "in_transit",
      "lastUpdated": "2023-10-27T14:30:00Z"
  }
}
```

**Feilrespons (400 Bad Request)**:
```json
{
  "error": "Ugyldig status: 'delivered'. Gyldige verdier er 'in_transit', 'delivered_to_warehouse', 'cancelled'."
}
```

---

## Sikkerhet

Hver autoriserte partner vil bli tildelt en unik API-nøkkel. Denne nøkkelen må inkluderes i `X-API-Key`-headeren for alle forespørsler. Forespørsler uten eller med en ugyldig nøkkel vil bli avvist med en `401 Unauthorized`-feil.

---

## Fremtidige Utvidelser

- **v1.1**: Eget endepunkt for å hente detaljer om ett enkelt henteoppdrag.
- **v1.2**: Webhooks for å proaktivt varsle partnere om nye oppdrag.

