const admin = require('firebase-admin');

// Assuming serviceAccountKey.json is in the root directory
const serviceAccount = require('./serviceAccountKey.json');

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
} catch (error) {
  if (error.code !== 'app/duplicate-app') {
    console.error('Firebase initialization error:', error);
  }
}

const db = admin.firestore();

// --- DATA FOR DPP ---

const products_dpp_registry = [
  {
    productId: "BAT-NCM-18650-1",
    productCategory: "Batteries",
    complianceStatus: "VERIFIED",
    lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
    dppData: {
      identification: {
        manufacturer: "EcoPower AS",
        batch: "EP-2024-Q3-001",
        manufacturingDate: "2024-08-15",
        dataCarrierUrl: "https://api.example.com/dpp/BAT-NCM-18650-1"
      },
      materials: [
        { materialName: "Lithium", recycledContentPercentage: 15, origin: "Chile", isSubstanceOfConcern: true },
        { materialName: "Cobalt", recycledContentPercentage: 25, origin: "DRC", isSubstanceOfConcern: true },
        { materialName: "Nickel", recycledContentPercentage: 30, origin: "Australia", isSubstanceOfConcern: false }
      ],
      sustainability: {
        carbonFootprintKgCO2e: 75,
        energyConsumptionKWh: 250
      },
      circularity: {
        repairabilityScore: 7.8,
        recyclingInstructionsUrl: "https://ecopower.no/recycling/BAT-NCM-18650-1",
        expectedLifetime: "8 years"
      }
    }
  },
  {
    productId: "BAT-LFP-21700-1",
    productCategory: "Batteries",
    complianceStatus: "PENDING_DATA",
    lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
    dppData: {
      identification: {
        manufacturer: "Nordic Cells",
        batch: "NC-2024-Q4-012",
        manufacturingDate: "2024-10-02",
        dataCarrierUrl: "https://api.example.com/dpp/BAT-LFP-21700-1"
      },
      materials: [
        { materialName: "Lithium", recycledContentPercentage: 20, origin: "Portugal", isSubstanceOfConcern: true },
        { materialName: "Iron", recycledContentPercentage: 90, origin: "Sweden", isSubstanceOfConcern: false },
        { materialName: "Phosphate", recycledContentPercentage: 0, origin: "Finland", isSubstanceOfConcern: false }
      ],
      sustainability: {
        carbonFootprintKgCO2e: null, // PENDING_DATA
        energyConsumptionKWh: 180
      },
      circularity: {
        repairabilityScore: 8.5,
        recyclingInstructionsUrl: "https://nordiccells.com/recycling-info",
        expectedLifetime: "10 years"
      }
    }
  }
];

const dpp_regulations_index = [
  {
    regulationId: "EU_BATTERY_2023_1542",
    productCategories: ["Batteries"],
    effectiveDate: admin.firestore.Timestamp.fromDate(new Date("2027-02-18")),
    dataSchemaDefinition: {
      requiredFields: [
        "identification.manufacturer",
        "identification.batch",
        "materials.materialName",
        "sustainability.carbonFootprintKgCO2e"
      ]
    }
  },
    {
    regulationId: "EU_TEXTILES_2024_WIP",
    productCategories: ["Textiles", "Footwear"],
    effectiveDate: admin.firestore.Timestamp.fromDate(new Date("2028-01-01")),
    dataSchemaDefinition: {
      requiredFields: [
        "identification.manufacturer",
        "materials.materialName",
        "materials.recycledContentPercentage",
        "circularity.recyclingInstructionsUrl"
      ]
    }
  }
];

const dpp_overview = {
    overallComplianceRate: 50.0,
    statusBreakdown: {
        verified: 1,
        pending: 1,
        nonCompliant: 0
    },
    upcomingDeadlines: [
        {
            regulationId: "EU_BATTERY_2023_1542",
            daysRemaining: Math.round((new Date("2027-02-18") - new Date()) / (1000 * 60 * 60 * 24))
        }
    ]
};


async function seedDppDatabase() {
    console.log("Starter seeding av DPP-databasen...");
    const batch = db.batch();

    try {
        // Opprett products_dpp_registry
        const productsRegistryCollection = db.collection('products_dpp_registry');
        products_dpp_registry.forEach(product => {
            const docRef = productsRegistryCollection.doc(product.productId);
            batch.set(docRef, product);
        });
        console.log(`✅ ${products_dpp_registry.length} dokumenter klargjort for 'products_dpp_registry'.`);

        // Opprett dpp_regulations_index
        const regulationsIndexCollection = db.collection('dpp_regulations_index');
        dpp_regulations_index.forEach(regulation => {
             const docRef = regulationsIndexCollection.doc(regulation.regulationId);
             batch.set(docRef, regulation);
        });
        console.log(`✅ ${dpp_regulations_index.length} dokumenter klargjort for 'dpp_regulations_index'.`);

        // Opprett dashboard_data/dpp_overview
        const dppOverviewDoc = db.collection('dashboard_data').doc('dpp_overview');
        batch.set(dppOverviewDoc, dpp_overview);
        console.log("✅ Dokumentet 'dashboard_data/dpp_overview' klargjort.");

        await batch.commit();
        console.log("DPP Database seeding fullført!");


    } catch (error) {
        console.error("❌ Feil under DPP-seeding:", error);
    }
}

seedDppDatabase();
