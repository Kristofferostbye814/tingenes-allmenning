
const { test, expect } = require('@playwright/test');

const uniqueProductId = `Test01-${new Date().getTime()}`;
let newProductId = null;

// Use a serial execution mode to ensure tests run in order
test.describe.configure({ mode: 'serial' });

test.describe('End-to-End Operational Cycle Test', () => {
  
  test('Del 1, Steg 1: Product Registration', async ({ page }) => {
    await page.goto('file://' + __dirname + '/tekniker.html');
    
    await page.fill('#brand', 'Makita Vinkelsliper');
    await page.fill('#model', uniqueProductId);
    await page.fill('#serial-number', 'SN-12345');
    await page.fill('#production-year', '2023');
    await page.selectOption('#quality-grade', 'A');
    await page.fill('#technician-comment', 'Testkommentar fra E2E-test.');
    await page.selectOption('#status', 'available');
    
    await page.click('button[type="submit"]');
    
    const successMessage = page.locator('#success-message');
    await expect(successMessage).toBeVisible({ timeout: 15000 });
    
    const messageText = await successMessage.innerText();
    expect(messageText).toContain('Produktet ble registrert med ID:');
    
    // Extract the new product ID for the next steps
    newProductId = messageText.split(':')[1].trim();
    console.log(`E2E Test - Steg 1 PASSED: Product registered with ID: ${newProductId}`);
    expect(newProductId).not.toBeNull();
  });

  test('Del 2, Steg 3: QR-code and Digital Product Pass', async ({ page }) => {
    expect(newProductId, 'Product ID must be set from previous test').not.toBeNull();
    
    await page.goto(`file://${__dirname}/product.html?id=${newProductId}`);
    
    // Check that the product details are displayed correctly
    await expect(page.locator('h1:has-text("Makita Vinkelsliper")')).toBeVisible();
    await expect(page.locator(`text=${uniqueProductId}`)).toBeVisible();
    await expect(page.locator('text=Tilgjengelig')).toBeVisible();

    console.log(`E2E Test - Steg 3 PASSED: Product page loaded and verified for ID: ${newProductId}`);
  });

  // Note: Steg 2, 4, 5, 6 involve direct backend/database verification which is hard to 
  // automate with Playwright without a proper backend API for test hooks. 
  // These steps would typically be verified by a separate integration test or manually.
  // For this simulation, we trust the visible frontend changes reflect backend state changes.
});
