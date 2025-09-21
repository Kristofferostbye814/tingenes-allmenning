const { test, expect } = require('@playwright/test');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc, setDoc } = require('firebase/firestore');

// Use a different projectId for testing to keep it isolated
const firebaseTestConfig = {
    projectId: 'test-skifter-dpp-pilot',
    apiKey: 'test-key',
    authDomain: "localhost",
    // Point to the running emulators
    firestore: {
        host: "localhost",
        port: 8080,
        ssl: false
    },
    auth: {
        host: "localhost",
        port: 9099
    }
};

// Helper to initialize and get Firestore instance for test setup/verification
function getTestFirestore() {
    const testApp = initializeApp(firebaseTestConfig, `test-app-${Date.now()}`);
    return getFirestore(testApp);
}

// Test data
const TEST_PRODUCT_TYPE_ID = "test-product-type-123";
const TEST_PRODUCT_TYPE_DATA = {
    name: "Test Miele Vaskemaskin",
    manufacturer: "Test Miele",
    gtin: "1234567890123",
    category: "hvitevarer",
    last_serial_number: 0,
};


test.beforeEach(async () => {
    // Seed the database before each test
    const db = getTestFirestore();
    const productTypeRef = doc(db, "product_types", TEST_PRODUCT_TYPE_ID);
    await setDoc(productTypeRef, TEST_PRODUCT_TYPE_DATA);
});

test.describe('Onboarding End-to-End Flow', () => {

    test('should register a new device and generate a QR code', async ({ page }) => {
        // 1. Navigate to the page
        await page.goto('/onboarding.html');

        // 2. Verify the auth gate is initially visible
        await expect(page.locator('#auth-gate')).toBeVisible();
        await expect(page.locator('#onboarding-content')).toBeHidden();

        // 3. Simulate authentication (this is a client-side hack for testing)
        // In a real app, you would log in via the UI.
        await page.evaluate(() => {
            document.getElementById('auth-gate').style.display = 'none';
            document.getElementById('onboarding-content').style.display = 'block';
        });

        // Wait for the dynamic content to be loaded
        await page.waitForSelector(`#product-type-select option[value="${TEST_PRODUCT_TYPE_ID}"]`);

        // 4. Fill out the form
        await page.selectOption('#product-type-select', TEST_PRODUCT_TYPE_ID);
        await page.selectOption('#condition-select', 'Brukt - God stand');

        // 5. Click the registration button
        await page.click('#register-button');

        // 6. Verify the results are displayed
        await expect(page.locator('#result-section')).toBeVisible();
        
        // Check for the QR code canvas element
        await expect(page.locator('#qr-code-container canvas')).toBeVisible();

        // Check that the generated UID is correct
        const expectedUid = `/01/${TEST_PRODUCT_TYPE_DATA.gtin}/21/1`;
        const expectedUrl = `https://skifter.no/dpp${expectedUid}`;
        await expect(page.locator('#generated-uid')).toHaveText(expectedUrl);

        // 7. Verify the database was updated correctly
        const db = getTestFirestore();
        const productTypeRef = doc(db, "product_types", TEST_PRODUCT_TYPE_ID);
        const docSnap = await getDoc(productTypeRef);

        expect(docSnap.exists()).toBe(true);
        expect(docSnap.data().last_serial_number).toBe(1);
    });
});
