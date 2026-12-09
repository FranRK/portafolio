import { expect, test } from '@playwright/test';

test.describe('Portfolio Terminal E2E', () => {
  test('loads UI cleanly, checks health, queries GitHub projects, and submits contact form', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const requestFailures: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (error) => {
      pageErrors.push(error.message);
    });
    page.on('requestfailed', (request) => {
      requestFailures.push(`${request.method()} ${request.url()} (${request.failure()?.errorText ?? 'failed'})`);
    });

    const healthResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/health') && res.request().method() === 'GET'
    );

    await page.goto('/');

    // b) Live /api/health status bar check
    const healthResponse = await healthResponsePromise;
    expect(healthResponse.status()).toBe(200);
    const healthJson = (await healthResponse.json()) as { status: string; service: string };
    expect(healthJson).toEqual({ status: 'ok', service: 'portfolio-backend' });

    await expect(page.locator('#health-dot')).toHaveClass(/is-online/);
    await expect(page.locator('#health-text')).toContainText('OK · portfolio-backend');

    // a) Verify initial page load produced no console errors or network failures
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(requestFailures).toEqual([]);

    // c) Trigger "projects" via command button and verify /api/github output
    const githubResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/github') && res.request().method() === 'GET'
    );
    await page.locator('button[data-cmd="projects"]').click();
    const githubResponse = await githubResponsePromise;

    if (githubResponse.status() === 200) {
      const repos = (await githubResponse.json()) as Array<{ name: string; html_url: string }>;
      expect(Array.isArray(repos)).toBe(true);
      if (repos.length > 0) {
        await expect(page.locator('.repo-card')).toHaveCount(repos.length);
        await expect(page.locator('.repo-card .repo-name').first()).toHaveText(repos[0].name);
      } else {
        await expect(page.locator('#terminal-output')).toContainText(
          'No se encontraron repositorios públicos.'
        );
      }
    } else {
      // Handle upstream GitHub API rate limiting gracefully if encountered in CI
      const errJson = (await githubResponse.json()) as { error?: string };
      expect(errJson.error).toBeTruthy();
      await expect(page.locator('#terminal-output')).toContainText('Error al consultar GitHub:');
    }

    // d) Trigger "contact" by typing in the terminal input and submit a valid POST /api/contact
    const commandInput = page.locator('#command-input');
    await commandInput.fill('contact');
    await commandInput.press('Enter');

    const contactForm = page.locator('.contact-form').last();
    await expect(contactForm).toBeVisible();

    await contactForm.locator('input[type="text"]').fill('Fran Test');
    await contactForm.locator('input[type="email"]').fill('fran@example.com');
    await contactForm.locator('textarea').fill('Mensaje E2E desde Playwright');

    const contactResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/contact') && res.request().method() === 'POST'
    );
    await contactForm.locator('button[type="submit"]').click();
    const contactResponse = await contactResponsePromise;

    expect(contactResponse.status()).toBe(200);
    const contactJson = (await contactResponse.json()) as { ok: boolean };
    expect(contactJson).toEqual({ ok: true });
    await expect(contactForm).toContainText('Mensaje enviado correctamente.');

    expect(pageErrors).toEqual([]);
    expect(requestFailures).toEqual([]);
  });
});
