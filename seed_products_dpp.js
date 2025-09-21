
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

// Initialize Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const products = [
  {
    product_name: "Vintage Wool Sweater",
    product_category: "textiles",
    is_complete: false,
    label_status: 'NEEDS_LABEL',
    identification: {
        unique_identifier: "VWS-2023-001",
        manufacturer: "Norwegian Wool Co.",
        model_number: "NWC-Classic-01",
        date_of_manufacture: "2023-10-26"
    },
    materials: {
        main_components: ["Wool", "Cotton (label)"],
        recyclability_rate: 85
    },
    sustainability: {
        energy_efficiency_rating: "N/A",
        carbon_footprint_kg_co2e: 15
    },
    circularity: {
        repairability_score: 8.5,
        expected_lifespan_years: 15,
        spare_parts_availability: false,
        disassembly_guide_url: "https://example.com/disassembly/vws-2023-001"
    },
    compliance: {
        dpp_regulation_version: "1.0",
        declarations: [
            { declaration_name: "Ecolabel", is_compliant: true }
        ]
    }
  },
  {
    product_name: "Portable Power Bank",
    product_category: "electronics",
    is_complete: false,
    label_status: 'NEEDS_LABEL',
    identification: {
        unique_identifier: "PPB-2023-002",
        manufacturer: "PowerUp Devices",
        model_number: "PUD-ChargeFast-10k",
        date_of_manufacture: "2023-08-15"
    },
    materials: {
        main_components: ["Lithium-ion Battery", "Plastic Casing", "Copper Wiring"],
        recyclability_rate: 60
    },
    sustainability: {
        energy_efficiency_rating: "A+",
        carbon_footprint_kg_co2e: 5
    },
    circularity: {
        repairability_score: 4.2,
        expected_lifespan_years: 5,
        spare_parts_availability: true,
        disassembly_guide_url: "https://example.com/disassembly/ppb-2023-002"
    },
    compliance: {
        dpp_regulation_version: "1.0",
        declarations: [
            { declaration_name: "CE", is_compliant: true },
            { declaration_name: "RoHS", is_compliant: true }
        ]
    }
  }
];

const seedDatabase = async () => {
  const collectionRef = db.collection('products_dpp');
  console.log("Seeding products_dpp collection...");

  for (const product of products) {
    try {
      // Check if a product with the same unique_identifier already exists
      const snapshot = await collectionRef.where('identification.unique_identifier', '==', product.identification.unique_identifier).get();
      if (snapshot.empty) {
        const docRef = await collectionRef.add(product);
        console.log(`Successfully created document with ID: ${docRef.id}`);
      } else {
        // Update existing documents that match the unique_identifier
        snapshot.forEach(async (doc) => {
          await collectionRef.doc(doc.id).update({ label_status: 'NEEDS_LABEL' });
          console.log(`Successfully updated document with ID: ${doc.id}`);
        });
      }
    } catch (error) {
      console.error("Error writing or updating document: ", error);
    }
  }

  console.log("Seeding finished.");
};

seedDatabase().then(() => {
    // Allows the script to exit
    process.exit(0);
}).catch(error => {
    console.error("An error occurred during seeding:", error);
    process.exit(1);
});
