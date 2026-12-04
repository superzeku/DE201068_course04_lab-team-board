import { expect, test } from '@playwright/test';

test('user can create, move across columns, reload, and delete a task', async ({ page }) => {
  const uniqueTitle = `E2E Task ${Date.now()}`;

  await page.goto('/');

  await page.locator('#task-title').fill(uniqueTitle);
  await page.locator('#task-assignee').fill('Lan');
  await page.locator('#task-priority').selectOption('high');
  await page.getByRole('button', { name: 'Add Task' }).click();

  const todoColumn = page.locator('section.column').filter({ hasText: 'To do' });
  const doingColumn = page.locator('section.column').filter({ hasText: 'Doing' });
  const doneColumn = page.locator('section.column').filter({ hasText: 'Done' });

  const todoCard = todoColumn.locator('article.card').filter({ hasText: uniqueTitle });
  await expect(todoCard).toBeVisible();
  await expect(todoCard).toContainText('Owner: Lan');
  await expect(todoCard.locator('.priority-badge')).toHaveText('High');

  await page.locator('#filter-priority').selectOption('low');
  await expect(todoColumn.locator('article.card').filter({ hasText: uniqueTitle })).toHaveCount(0);

  await page.locator('#filter-priority').selectOption('high');
  await expect(todoCard).toBeVisible();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(todoCard).toBeVisible();

  await todoCard.getByRole('button', { name: '→' }).click();
  const doingCard = doingColumn.locator('article.card').filter({ hasText: uniqueTitle });
  await expect(doingCard).toBeVisible();

  await doingCard.getByRole('button', { name: '→' }).click();
  const doneCard = doneColumn.locator('article.card').filter({ hasText: uniqueTitle });
  await expect(doneCard).toBeVisible();

  await page.reload();

  const persistedCard = doneColumn.locator('article.card').filter({ hasText: uniqueTitle });
  await expect(persistedCard).toBeVisible();
  await expect(persistedCard.locator('.priority-badge')).toHaveText('High');

  page.once('dialog', (dialog) => dialog.accept());
  await persistedCard.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('article.card').filter({ hasText: uniqueTitle })).toHaveCount(0);
});
