// e2e/example.spec.js
const { test, expect } = require('@playwright/test');

test('Hjemmesiden laster og har riktig tittel', async ({ page }) => {
  // Steg 1: Naviger til siden. Playwright bruker automatisk
  // baseURL fra konfigurasjonsfilen (http://127.0.0.1:8080).
  await page.goto('/');

  // Steg 2: Verifiser at sidens tittel er korrekt.
  // Vi bruker et regulært uttrykk for å være fleksible.
  await expect(page).toHaveTitle(/Tingenes Allmenning/);

  // Steg 3 (Bonus): Verifiser at hovedoverskriften er synlig.
  // Dette er en mer robust sjekk enn bare tittelen.
  await expect(page.getByRole('heading', { name: 'Tingenes Allmenning' })).toBeVisible();
});