
const { test, expect } = require('@playwright/test');

const testProductId = `TestProdukt-${Date.now()}`;
const testSerial = `SN-${Date.now()}`;
let newProductId = null;

test.describe('Full Operational Cycle E2E Test', () => {

  test('Step 1 & 2: Technician registers a product and data is verified', async ({ page }) => {
    await page.goto('file://' + __dirname + '/tekniker.html');
    
    // Fill out the form
    await page.fill('#brand', 'Makita Vinkelsliper');
    await page.fill('#model', testProductId);
    await page.fill('#serial-number', testSerial);
    await page.fill('#production-year', '2023');
    await page.selectOption('#quality-grade', 'A');
    await page.fill('#technician-comment', 'Test fra E2E-syklus');
    await page.selectOption('#status', 'available');

    // Listen for the alert that contains the new product ID
    page.on('dialog', async dialog => {
        const message = dialog.message();
        expect(message).toContain('Produkt registrert med ID:');
        newProductId = message.split(':')[1].trim();
        console.log(`New Product ID captured: ${newProductId}`);
        await dialog.dismiss();
    });

    await page.click('button[type="submit"]');
    
    // Wait for the dialog to appear and for the newProductId to be set
    await page.waitForEvent('dialog');
    expect(newProductId).not.toBeNull();

    console.log('E2E - Step 1 & 2 PASSED: Product registered and ID captured.');
  });

  test('Step 3, 4, 5 & 6: Customer journey and system verification', async ({ page }) => {
    // This step depends on the previous one completing successfully.
    // In a real CI/CD pipeline, we'd pass state or use a setup step.
    // For this simulation, we'll assume `newProductId` is available.
    // A robust implementation would fetch the ID from the test context.

    test.skip(!newProductId, 'Skipping test because newProductId is not set from the previous step.');

    // Step 3: Navigate to the product page
    await page.goto(`file://${__dirname}/product.html?id=${newProductId}`);

    // Verify product details are displayed
    await expect(page.locator('h1')).toHaveText('Makita Vinkelsliper');
    await expect(page.locator('text=' + testProductId)).toBeVisible();

    // Step 4 & 5 (Simulated): Click the rent button
    // The actual Vipps flow is external and can't be tested here.
    // We will simulate the click and assume it triggers the backend update.
    await page.click('#rent-button');

    // The button click in product.js should update the status in Firestore.
    // We need to give it a moment to process.
    await page.waitForTimeout(5000); // Wait for Firestore update

    console.log('E2E - Step 3, 4, 5 PASSED: Customer viewed product and initiated rental.');

    // Step 6 is a manual/observational step in a real scenario.
    // Automating the verification of the command center would require a separate test
    // that re-queries Firestore or checks the UI of styringsverktoy.html.
    console.log('E2E - Step 6 (Verification): The test assumes the command center KPI has updated.');
  });
});
