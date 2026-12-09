import { expect, test } from '@playwright/test';

const LINKEDIN_URL = 'https://www.linkedin.com/in/francisco-valentin-recalde-9622133a5/';

test.describe('Portfolio Terminal E2E', () => {
  test('loads curated projects, opens dedicated project page, toggles optional shell, and submits contact form', async ({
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
      requestFailures.push(
        `${request.method()} ${request.url()} (${request.failure()?.errorText ?? 'failed'})`
      );
    });

    const healthResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/health') && res.request().method() === 'GET'
    );

    await page.goto('/');

    // Work in progress modal appears on entry and can be dismissed
    await expect(page.locator('#wip-modal')).toBeVisible();
    await page.locator('#close-wip-btn').click();
    await expect(page.locator('#wip-modal')).toBeHidden();

    // Profile, LinkedIn, and terminal hidden by default
    await expect(page.getByRole('heading', { name: 'Francisco Valentin Recalde' })).toBeVisible();
    await expect(page.locator(`a[href="${LINKEDIN_URL}"]`).first()).toBeVisible();
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Live /api/health status check
    const healthResponse = await healthResponsePromise;
    expect(healthResponse.status()).toBe(200);
    const healthJson = (await healthResponse.json()) as { status: string; service: string };
    expect(healthJson).toEqual({ status: 'ok', service: 'portfolio-backend' });

    await expect(page.locator('#health-dot')).toHaveClass(/is-online/);
    await expect(page.locator('#health-text')).toContainText('OK · portfolio-backend');

    // Curated projects showcase renders selected projects
    await expect(page.locator('#projects-showcase .project-card')).toHaveCount(5);
    await expect(page.locator('#projects-showcase')).toContainText('MarioBros-UNS');
    await expect(page.locator('#projects-showcase')).toContainText('Proyecto de Arquitectura');

    // Open and close optional terminal drawer via center hero button
    await page.locator('#open-terminal-hero-btn').click();
    await expect(page.locator('#terminal-panel')).toBeVisible();
    await page.locator('#open-terminal-hero-btn').click();
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Open optional terminal drawer via topbar toggle button
    await page.locator('#toggle-terminal-btn').click();
    await expect(page.locator('#terminal-panel')).toBeVisible();

    // Trigger "projects" via command button in terminal drawer (/api/github live)
    let githubRateLimited = false;
    const terminalGithubPromise = page.waitForResponse(
      (res) => res.url().includes('/api/github') && res.request().method() === 'GET'
    );
    await page.locator('button[data-cmd="projects"]').click();
    const terminalGithubResponse = await terminalGithubPromise;

    if (terminalGithubResponse.status() === 200) {
      const repos = (await terminalGithubResponse.json()) as Array<{ name: string; html_url: string }>;
      expect(Array.isArray(repos)).toBe(true);
      if (repos.length > 0) {
        await expect(page.locator('#terminal-output .repo-card')).toHaveCount(repos.length);
        await expect(page.locator('#terminal-output .repo-card .repo-name').first()).toHaveText(
          repos[0].name
        );
      } else {
        await expect(page.locator('#terminal-output')).toContainText(
          'No se encontraron repositorios públicos.'
        );
      }
    } else {
      githubRateLimited = true;
      const errJson = (await terminalGithubResponse.json()) as { error?: string };
      expect(errJson.error).toBeTruthy();
      await expect(page.locator('#terminal-output')).toContainText('Error al consultar GitHub:');
    }

    // Trigger "contact" by typing in the terminal input and submit POST /api/contact
    const commandInput = page.locator('#command-input');
    await commandInput.fill('contact');
    await commandInput.press('Enter');

    const contactForm = page.locator('#terminal-output .contact-form').last();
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

    // Close terminal drawer
    await page.locator('#close-terminal-btn').click();
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Navigate to dedicated project detail page and return
    await page.locator('#projects-showcase a[href="/proyectos/portafolio"]').first().click();
    await expect(page).toHaveURL(/\/proyectos\/portafolio\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'portafolio' })).toBeVisible();
    await expect(page.locator('#health-text')).toContainText('OK · portfolio-backend');
    await page.getByRole('link', { name: '← Volver a proyectos' }).click();
    await expect(page).toHaveURL(/\/#proyectos$/);

    const unexpectedConsoleErrors = githubRateLimited
      ? consoleErrors.filter((msg) => !msg.includes('status of 502'))
      : consoleErrors;

    expect(unexpectedConsoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(requestFailures).toEqual([]);
  });
});
