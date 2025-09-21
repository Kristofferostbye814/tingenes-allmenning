const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors")({ origin: true });

admin.initializeApp();
const db = admin.firestore();

/**
 * Fetches DPP data based on API key roles.
 * @type {functions.HttpsFunction}
 */
exports.dppApi = functions.region("europe-west1").https.onRequest(async (req, res) => {
    cors(req, res, async () => {
        // 1. Validate API Key from Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).send("Unauthorized: Missing or invalid API key.");
            return;
        }
        const apiKey = authHeader.split("Bearer ")[1];

        // 2. Find the key and associated roles in Firestore
        let apiKeyData;
        try {
            const apiKeySnapshot = await db.collection("api_keys").where("key", "==", apiKey).limit(1).get();
            if (apiKeySnapshot.empty) {
                res.status(401).send("Unauthorized: API key not found.");
                return;
            }
            apiKeyData = apiKeySnapshot.docs[0].data();
        } catch (error) {
            console.error("API Key validation error:", error);
            res.status(500).send("Internal Server Error during key validation.");
            return;
        }

        // 3. Extract Product ID from URL
        const productId = req.path.split("/").pop();
        if (!productId) {
            res.status(400).send("Bad Request: Product ID is missing from the URL.");
            return;
        }

        // 4. Fetch the DPP from 'products_dpp' collection
        let dppData;
        try {
            const dppDoc = await db.collection("products_dpp").doc(productId).get();
            if (!dppDoc.exists) {
                res.status(404).send(`Not Found: No product found with ID: ${productId}`);
                return;
            }
            dppData = dppDoc.data();
        } catch (error) {
            console.error(`Error fetching DPP ${productId}:`, error);
            res.status(500).send("Internal Server Error during data retrieval.");
            return;
        }

        // 5. Role-based data filtering (CRITICAL step)
        const filteredData = filterDataBasedOnRoles(dppData, apiKeyData.roles || {});

        // 6. Return the filtered data
        res.status(200).json(filteredData);
    });
});

/**
 * Filters the DPP data object based on the roles of the API key holder.
 * @param {object} fullData The complete DPP data from Firestore.
 * @param {object} roles The roles object associated with the API key (e.g., { repairer: true }).
 * @returns {object} A new object containing only the data the user is permitted to see.
 */
function filterDataBasedOnRoles(fullData, roles) {
    const publicData = {
        identification: fullData.identification,
        manufacturer: fullData.manufacturer,
    };

    const protectedData = {};

    // Example of role-based filtering:
    // A 'repairer' gets access to the circularity (repair_score) data.
    if (roles.repairer) {
        if (fullData.circularity) {
            protectedData.circularity = fullData.circularity;
        }
    }
    
    // A 'sustainability_analyst' gets access to sustainability data.
    if (roles.sustainability_analyst) {
        if (fullData.sustainability) {
            protectedData.sustainability = fullData.sustainability;
        }
    }
    
    // A 'pricing_partner' could get access to pricing data.
    if (roles.pricing_partner) {
        if (fullData.pricing) {
            protectedData.pricing = fullData.pricing;
        }
    }

    return { ...publicData, ...protectedData };
}
