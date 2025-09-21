
const { test, expect } = require('@playwright/test');

test.describe('Task Engine Integration Test', () => {
  test('should fetch and display prioritized tasks from Firestore', async ({ page }) => {
    // Navigate to the task engine page
    // Using file:// path since we don't have a running server in the test environment
    await page.goto('file://' + __dirname + '/task-engine.html');

    // Wait for the initial "Styringsmotor starter..." message
    await page.waitForSelector('text=Styringsmotor starter...');

    // Wait for the tasks to be rendered. We can look for the container to have children.
    // A more robust selector would be to look for the card elements.
    const taskContainer = page.locator('#task-list-container');
    
    // Wait for at least one card to appear, with a generous timeout for the network request
    await expect(taskContainer.locator('.card').first()).toBeVisible({ timeout: 20000 });

    // Check if there are multiple tasks rendered
    const taskCount = await taskContainer.locator('.card').count();
    expect(taskCount).toBeGreaterThan(0);

    console.log(`Integration test PASSED: Found and rendered ${taskCount} tasks.`);
  });
});
