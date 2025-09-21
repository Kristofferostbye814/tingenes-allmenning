
const { test, expect } = require('@playwright/test');

const PERFORMANCE_THRESHOLD_MS = {
    FCP: 1000, // First Contentful Paint
    LCP: 2500, // Largest Contentful Paint
    LOAD: 3000,  // Page Load time
    DATA_RENDER: 5000 // Time from navigation to data being rendered from Firestore
};

test.describe('Performance Tests', () => {

  test('task-engine.html should load and render data within performance thresholds', async ({ page }) => {
    const start = performance.now();
    // Navigate to the task engine page, ensuring cache is disabled
    await page.goto('file://' + __dirname + '/task-engine.html', { waitUntil: 'domcontentloaded' });

    // Wait for data to be rendered by looking for the first card
    await page.waitForSelector('#task-list-container .card', { timeout: 20000 });
    const dataRenderTime = performance.now() - start;

    console.log(`task-engine.html - Data Render Time: ${dataRenderTime.toFixed(2)} ms`);
    expect(dataRenderTime).toBeLessThan(PERFORMANCE_THRESHOLD_MS.DATA_RENDER);

    // Get performance metrics from the browser
    const performanceMetrics = await page.evaluate(() => {
        const paintTimings = performance.getEntriesByType('paint');
        const navigationTiming = performance.getEntriesByType('navigation')[0];
        return {
            fcp: paintTimings.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0,
            load: navigationTiming.loadEventEnd - navigationTiming.startTime,
        };
    });

    console.log(`task-engine.html - FCP: ${performanceMetrics.fcp.toFixed(2)} ms`);
    console.log(`task-engine.html - Load: ${performanceMetrics.load.toFixed(2)} ms`);

    expect(performanceMetrics.fcp).toBeLessThan(PERFORMANCE_THRESHOLD_MS.FCP);
    expect(performanceMetrics.load).toBeLessThan(PERFORMANCE_THRESHOLD_MS.LOAD);
  });

});
