
import { test, expect } from '@playwright/test';

// Test for DPP Compliance Drill-down funksjonalitet
test('bruker kan drille ned fra dashboard til en detaljside for compliance', async ({ page }) => {
  // 1. Naviger til hoveddashboardet
  await page.goto('/styringsverktoy.html');

  // 2. Vent til en lenke for en kategori er synlig og klikk på den
  // Vi bruker 'textiles' som et konkret eksempel
  const textilesLink = page.locator('a[href="compliance_details.html?category=textiles"]');
  await expect(textilesLink).toBeVisible({ timeout: 10000 }); // Venter opptil 10s på at data skal lastes
  await textilesLink.click();

  // 3. Verifiser at URL-en er korrekt
  await expect(page).toHaveURL('/compliance_details.html?category=textiles');

  // 4. Verifiser at tittelen på den nye siden er korrekt og gjenspeiler kategorien
  const pageTitle = page.locator('#page-title');
  await expect(pageTitle).toHaveText('Produkter med manglende data for: Textiles');

  // 5. Verifiser at produktlisten (eller meldingen) lastes inn
  const productContainer = page.locator('#product-list-container');
  await expect(productContainer).not.toBeEmpty(); // Sjekker at containeren har fått innhold
});
