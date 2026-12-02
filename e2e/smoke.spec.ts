import { expect, test } from '@playwright/test';

test('loads TeamBoard home page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Team\s*Board/i);
});
