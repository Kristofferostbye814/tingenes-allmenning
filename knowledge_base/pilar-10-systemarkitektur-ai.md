# Pilar-dokument #10: Systemarkitektur for AI-Tjenester

**Status:** Utkast

**Versjon:** 0.9

Dette dokumentet gir en detaljert teknisk beskrivelse og konkrete kodeeksempler for implementering av AI-drevne funksjoner i plattformen, spesifikt for "Automatisk utfylling" (OCR) og "Tinder for Deler" (Visuelt Søk). Dokumentet er en direkte oversettelse av strategien definert i "Pilar 9".

## Del 1: Intelligent OCR-Strukturering (Inspirert av Bank-apper)

Målet er å konvertere et bilde av en produktetikett til strukturert data. Suksessen ligger i Post-processing av råteksten fra OCR-tjenesten.

### 1A: Backend (OCR API-kall)

En Cloud Function kaller Google Vision OCR API. Funksjonen forventer at bildet allerede er lastet opp til Google Cloud Storage (GCS).

**Sti:** `functions/index.js`

```javascript
const vision = require('@google-cloud/vision').v1;
const functions = require('firebase-functions');
// ... (andre imports og initialisering)

const ocrClient = new vision.ImageAnnotatorClient();

/**
 * Kaller Google Vision OCR API for å hente all tekst fra et bilde i GCS.
 */
exports.extractTextFromImage = functions.region('europe-west1').https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Du må være innlogget.');
    }

    const { gcsUri } = data;

    if (!gcsUri || !gcsUri.startsWith('gs://')) {
        throw new functions.https.HttpsError('invalid-argument', 'Gyldig gcsUri er påkrevd.');
    }

    try {
        // Utfør OCR (Text Detection)
        const [result] = await ocrClient.textDetection(gcsUri);
        const detections = result.textAnnotations;

        if (detections && detections.length > 0) {
            // Den første oppføringen inneholder all den gjenkjente teksten
            const fullText = detections[0].description;
            return { success: true, fullText: fullText };
        } else {
            return { success: false, message: 'Ingen tekst funnet i bildet.' };
        }
    } catch (error) {
        console.error('Feil under OCR-analyse:', error);
        throw new functions.https.HttpsError('internal', 'Feil under OCR-analyse.', error.message);
    }
});
```

### 1B: Frontend (Intelligent Post-processing)

Dette er det kritiske steget hvor vi legger til intelligensen for å tolke råteksten.

**Sti:** `public/kitchen.js` (eller en dedikert `ocrHelper.js`)

```javascript
/**
 * Analyserer rå OCR-tekst fra en produktetikett for å trekke ut strukturert data.
 * Bruker Regex og fallback-logikk.
 */
function extractProductInfoFromOCR(rawOcrText) {
    const extractedData = {
        manufacturer: null,
        model: null,
        serialNumber: null
    };

    if (!rawOcrText) return extractedData;

    // 1. Normalisering og Oppdeling
    const normalizedText = rawOcrText.toLowerCase();
    const lines = rawOcrText.split('\n');

    // 2. Finn Serienummer (Det mest kritiske feltet)
    // Regex: Ser etter mønstre som "S/N:", "Serial:", "SN:" (case-insensitive)
    const serialRegex = /(s\/n:|serial\s*number:|serienr:|sn:)\s*([a-zA-Z0-9-]+)/i;
    const serialMatch = rawOcrText.match(serialRegex);
    
    if (serialMatch && serialMatch[2]) {
        extractedData.serialNumber = serialMatch[2].trim();
    } else {
        // FALLBACK-LOGIKK: Se etter lange alfanumeriske strenger på egne linjer.
        const potentialSerial = lines.find(line => /^[A-Z0-9-]{10,}$/i.test(line.trim()));
        if (potentialSerial) {
            extractedData.serialNumber = potentialSerial.trim();
        }
    }

    // 3. Finn Modellnummer
    const modelRegex = /(model:|mod:|type:|modell:|p\/n:)\s*([a-zA-Z0-9\s-]+)/i;
    const modelMatch = rawOcrText.match(modelRegex);

    if (modelMatch && modelMatch[2]) {
        extractedData.model = modelMatch[2].trim();
    }

    // 4. Finn Produsent (Inspirert av Vivino - bruker ordbok)
    const knownBrands = ["miele", "bosch", "siemens", "electrolux", "ikea", "samsung", "lg"];
    for (const brand of knownBrands) {
        if (normalizedText.includes(brand)) {
            extractedData.manufacturer = brand.charAt(0).toUpperCase() + brand.slice(1);
            break; 
        }
    }

    return extractedData;
}
```

## Del 2: Visuell Søk – "Tinder for Deler" (Inspirert av Pinterest)

Vi bruker Google Vision Product Search for å finne visuelt like gjenstander.

### 2A: Frontend (Opplasting til GCS)

En hjelpefunksjon for å laste opp bildet fra brukerens enhet til GCS, da Vision API fungerer best med GCS URI-er.

**Sti:** `public/storageHelper.js`

```javascript
/**
 * Laster opp brukerens bilde til GCS og returnerer GCS URI.
 */
async function uploadImageToGCS(file, storageRef, folder = 'visual_search_uploads') {
    if (!file) return null;

    const uniqueFileName = `${folder}/${Date.now()}-${file.name}`;
    const imageRef = storageRef.child(uniqueFileName);

    try {
        const snapshot = await imageRef.put(file);
        const bucketName = snapshot.metadata.bucket;
        const gcsUri = `gs://${bucketName}/${uniqueFileName}`;
        return gcsUri;
    } catch (error) {
        console.error("Feil under opplasting til GCS:", error);
        throw new Error("Kunne ikke laste opp bildet.");
    }
}
```

### 2B: Backend (Visuell Søkefunksjon)

Denne Cloud Function mottar en GCS URI for et nytt bilde, finner de mest visuelt like gjenstandene i vårt register, og beriker resultatet med data fra Firestore.

**Sti:** `functions/index.js`

```javascript
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const vision = require('@google-cloud/vision').v1;

const imageAnnotatorClient = new vision.ImageAnnotatorClient();
const db = admin.firestore();

// Konfigurasjon
const LOCATION = 'europe-west1';
const PRODUCT_SET_ID = 'tingenes-allmenning-deler';
const PRODUCT_CATEGORY = 'general-v1';

/**
 * Utfører et visuelt søk mot det indekserte registeret.
 */
exports.findSimilarItems = functions.region(LOCATION).https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Du må være innlogget.');
    }

    const { gcsUri } = data;
    const projectId = process.env.GCLOUD_PROJECT;

    if (!gcsUri || !gcsUri.startsWith('gs://')) {
        throw new functions.https.HttpsError('invalid-argument', 'Gyldig gcsUri er påkrevd.');
    }

    const productSetPath = vision.v1.ProductSearchClient.productSetPath(
        projectId,
        LOCATION,
        PRODUCT_SET_ID
    );

    const request = {
        image: { source: { gcsImageUri: gcsUri } },
        features: [{ type: 'PRODUCT_SEARCH' }],
        imageContext: {
            productSearchParams: {
                productSet: productSetPath,
                productCategories: [PRODUCT_CATEGORY],
            }
        }
    };

    try {
        const [response] = await imageAnnotatorClient.batchAnnotateImages({ requests: [request] });
        const results = response.responses[0].productSearchResults?.results;

        if (!results || results.length === 0) {
            return { success: true, matches: [] };
        }

        const formattedResults = results.map(result => ({
            productId: result.product.name.split('/').pop(),
            score: result.score,
        }));

        // Berik med Firestore-data
        const topMatches = formattedResults.slice(0, 10);
        const firestorePromises = topMatches.map(match => 
            db.collection('marketplace_items').doc(match.productId).get()
        );
        const firestoreSnapshots = await Promise.all(firestorePromises);
        
        const finalMatches = [];
        firestoreSnapshots.forEach((snapshot, index) => {
            if (snapshot.exists) {
                finalMatches.push({
                    ...topMatches[index],
                    data: snapshot.data()
                });
            }
        });

        return { success: true, matches: finalMatches };

    } catch (error) {
        functions.logger.error('Feil under visuelt søk:', error);
        throw new functions.https.HttpsError('internal', 'En feil oppstod under visuelt søk.');
    }
});
```