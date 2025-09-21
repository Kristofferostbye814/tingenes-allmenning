
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, updateDoc } = require('firebase/firestore');

// IMPORTANT: Replace with your actual Firebase project configuration
const firebaseConfig = {
  projectId:"skifter-dpp-pilot",
  appId:"1:981751931588:web:f2868f83f9f3bfe6155f91",
  storageBucket:"skifter-dpp-pilot.firebasestorage.app",
  apiKey:"AIzaSyBwcQPyK2eeEktyM22z2wNdfFjpIpSzpf8",
  authDomain:"skifter-dpp-pilot.firebaseapp.com",
  messagingSenderId:"981751931588"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function setupFirestore() {
  try {
    console.log('Starting Firestore setup...');

    // 1. Create test products in 'products_dpp' collection
    console.log('Creating documents in products_dpp...');
    await setDoc(doc(db, 'products_dpp', 'TEST_PROD_123'), {
      product_uid: "TEST_PROD_123",
      product_category: "textiles",
      is_complete: true,
      materials: { composition: ["cotton"] }
    });
    await setDoc(doc(db, 'products_dpp', 'TEST_PROD_456'), {
      product_uid: "TEST_PROD_456",
      product_category: "electronics",
      is_complete: false,
      materials: { composition: ["plastic", "metal"] }
    });
    console.log('-> Successfully created test products.');

    // 2. Update 'system_status' document with 'dpp_compliance_overview' map
    console.log('Updating system_status document...');
    const systemStatusRef = doc(db, 'dashboard_data', 'system_status');
    await updateDoc(systemStatusRef, {
      dpp_compliance_overview: {
        textiles: {
          compliant_products: 0,
          total_products: 0,
          deadline: "2027-12-31"
        },
        electronics: {
            compliant_products: 0,
            total_products: 0,
            deadline: "2026-12-31"
        }
      }
    });
    console.log('-> Successfully updated system_status.');

    console.log('\nFirestore setup completed successfully!');

  } catch (error) {
    console.error('Error setting up Firestore:', error);
  } finally {
    // Terminate the script
    process.exit(0);
  }
}

setupFirestore();
