import { test, expect } from '@playwright/test';

test.describe('Ofertas member page', () => {
  test('shows the welcome widget with member name and default store', async ({ page }) => {
    await page.goto('/memberID/5550001');

    await expect(page.locator('.card-header')).toContainText('Bienvenido! Alice');

    // Wait for the React islands to hydrate (the product grid appears), then the
    // TopBar store update propagates to the welcome card (store name replaces "Cargando...").
    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(10);

    // The welcome card is the .card.text-center in the first bootstrap container
    // (the TopBar navbar — which comes first in the DOM — also contains a .container).
    // The store name propagates from the TopBar island after it hydrates; under load that
    // chain can exceed the default 10s expectation window, so allow 30s.
    const welcomeBody = page.locator('.card.text-center .card-body');
    await expect(welcomeBody).toContainText('Sucursal Centro', { timeout: 30_000 });

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('welcome', { body: Buffer.from(png), contentType: 'image/png' });
  });

  test('renders the first page of the product grid (10 of the store\'s offers)', async ({ page }) => {
    await page.goto('/memberID/5550001');

    const footers = page.locator('.card-footer:has-text("Descuento:")');
    await expect(footers).toHaveCount(10);

    await expect(page.locator('p:has-text("Productos encontrados") .badge')).toContainText('10');

    // Product images are direct children of each .card (siblings of .card-body)
    const cards = page.locator('.card:has(.card-footer:has-text("Descuento:"))');
    await expect(cards).toHaveCount(10);
    for (let i = 0; i < 10; i++) {
      const img = cards.nth(i).locator('img').first();
      await expect(img).toHaveAttribute('src', /prod-\d+\.svg/);
      await expect(img).toBeVisible();
    }

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('grid-page-1', { body: Buffer.from(png), contentType: 'image/png' });
  });

  test('switches the store from the dropdown', async ({ page }) => {
    await page.goto('/memberID/5550001');

    const footers = page.locator('.card-footer:has-text("Descuento:")');
    await expect(footers).toHaveCount(10);

    await page.locator('button:has-text("Seleccione una sucursal")').click();
    await page.locator('button.dropdown-item[data-value="1002"]').click();

    await expect(page.locator('.badge')).toContainText('7');
    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(7);

    // Product cards only (the welcome card is a .card too — scope via the offer footer).
    const firstCard = page.locator('.card:has(.card-footer:has-text("Descuento:"))').first();
    await expect(firstCard).toContainText('Bebida Cola 1 L');

    // The welcome card is the .card.text-center (unique: product cards have no text-center).
    const welcomeBody = page.locator('.card.text-center .card-body');
    await expect(welcomeBody).toContainText('Sucursal Norte');

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('store-switch-norte', { body: Buffer.from(png), contentType: 'image/png' });
  });

  test('filters products with the search box', async ({ page }) => {
    await page.goto('/memberID/5550001');

    const footers = page.locator('.card-footer:has-text("Descuento:")');
    await expect(footers).toHaveCount(10);

    await page.locator('button:has-text("Seleccione una sucursal")').click();
    await page.locator('button.dropdown-item[data-value="1002"]').click();

    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(7);

    await page.fill('input[name="searchProducts"]', 'Cola');
    await page.locator('button:has-text("Buscar")').click();

    await expect(page.locator('.badge')).toContainText('1');
    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(1);

    // Product cards only (the welcome card is a .card too — scope via the offer footer).
    const firstCard = page.locator('.card:has(.card-footer:has-text("Descuento:"))').first();
    await expect(firstCard).toContainText('Bebida Cola 1 L');

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('search-cola', { body: Buffer.from(png), contentType: 'image/png' });
  });

  test('paginates the product grid', async ({ page }) => {
    await page.goto('/memberID/5550002');

    await expect(page.locator('.badge')).toContainText('12');
    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(10);

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('pagination-page-1', { body: Buffer.from(png), contentType: 'image/png' });

    await page.locator('a.pagination-link:has-text("›"), .pagination a:has-text("›"), nav[role="navigation"] a:has-text("›")').first().click();

    await expect(page.locator('.card-footer:has-text("Descuento:")')).toHaveCount(2);

    // Product cards only (the welcome card is a .card too — scope via the offer footer).
    const firstCard = page.locator('.card:has(.card-footer:has-text("Descuento:"))').first();
    await expect(firstCard).toContainText('Pasta Espagueti 500 g');

    const png2 = await page.screenshot({ fullPage: true });
    await test.info().attach('pagination-page-2', { body: Buffer.from(png2), contentType: 'image/png' });
  });

  test('returns the 404 page for an unknown member', async ({ page }) => {
    const response = await page.goto('/memberID/9999999');

    await expect(response?.status()).toBe(404);

    await expect(page.locator('body')).toContainText('Página no encontrada');

    const png = await page.screenshot({ fullPage: true });
    await test.info().attach('404-page', { body: Buffer.from(png), contentType: 'image/png' });
  });
});
