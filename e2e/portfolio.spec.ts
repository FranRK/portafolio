import { expect, test } from '@playwright/test';

const LINKEDIN_URL = 'https://www.linkedin.com/in/francisco-valentin-recalde-9622133a5/';

test.describe('Portfolio Terminal E2E', () => {
  test('loads curated projects, toggles rudimentary console with Ctrl+., runs CLI commands, and submits contact form', async ({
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

    await page.goto('/');

    // Work in progress modal appears on entry and can be dismissed
    await expect(page.locator('#wip-modal')).toBeVisible();
    await page.locator('#close-wip-btn').click();
    await expect(page.locator('#wip-modal')).toBeHidden();

    // Profile, LinkedIn, ticker, and terminal hidden by default
    await expect(page.getByRole('heading', { name: 'Francisco Valentin Recalde' })).toBeVisible();
    await expect(page.locator(`a[href="${LINKEDIN_URL}"]`).first()).toBeVisible();
    await expect(page.locator('header [data-command-ticker]')).toBeVisible();
    await expect(page.locator('footer [data-command-ticker]')).toHaveCount(0);
    await expect(page.locator('#terminal-panel')).toBeHidden();
    await expect(page.locator('button[data-cmd]')).toHaveCount(0);
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 01 / 04');
    await expect(page.locator('#proyectos')).toBeHidden();

    // Verify backend /api/health endpoint is ok and UI pill was removed
    await expect(page.locator('#health-dot')).toHaveCount(0);
    await expect(page.locator('#health-text')).toHaveCount(0);
    const healthResponse = await page.request.get('/api/health');
    expect(healthResponse.status()).toBe(200);
    const healthJson = (await healthResponse.json()) as { status: string; service: string };
    expect(healthJson).toEqual({ status: 'ok', service: 'portfolio-backend' });

    // Flip to Proyectos spread (Pliego 02) via bottom/magazine navigation
    await page.locator('#next-spread-btn').click();
    await expect(page.locator('#proyectos')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 02 / 04');

    // TopBar edition number N.º 17 triggers tiny easter egg without changing active spread
    await expect(page.locator('#edition-number-btn')).toHaveText('N.º 17');
    await page.locator('#edition-number-btn').click();
    await expect(page.locator('#edition-easter-egg')).toBeVisible();
    await expect(page.locator('#edition-easter-egg')).toContainText('17 · es mi número favorito');
    await expect(page.locator('#proyectos')).toBeVisible();
    await page.locator('#edition-number-btn').click();
    await expect(page.locator('#edition-easter-egg')).toBeHidden();

    // Curated projects showcase renders selected projects with 2024 for MarioBros-UNS and 2026 for others
    await expect(page.locator('#projects-showcase .project-card')).toHaveCount(5);
    await expect(page.locator('#projects-showcase')).toContainText('EcoAhorro Bahía');
    await expect(page.locator('#projects-showcase')).toContainText('Equipo de EcoAhorro');

    const marioCard = page.locator('#projects-showcase .project-card', { hasText: 'MarioBros-UNS' });
    await expect(marioCard).toContainText('2024');
    const repairDashCard = page.locator('#projects-showcase .project-card', { hasText: 'RepairDash · Feedback App' });
    await expect(repairDashCard).toContainText('2026');
    await expect(repairDashCard).toContainText('Equipo RepairDash');

    // Hovering EcoAhorro, MarioBros and RepairDash cards reveals screenshot previews and vibrant hover shadow
    await marioCard.hover();
    await expect(marioCard.locator('.project-hover-preview')).toHaveCSS('opacity', '1');
    await expect(marioCard.locator('.project-hover-preview img')).toHaveCount(3);
    await expect(marioCard.locator('.project-hover-preview img').first()).toHaveJSProperty('complete', true);

    await repairDashCard.hover();
    await expect(repairDashCard.locator('.project-hover-preview')).toHaveCSS('opacity', '1');
    await expect(repairDashCard.locator('.project-hover-preview img')).toHaveCount(3);
    await expect(repairDashCard.locator('.project-hover-preview img').first()).toHaveJSProperty('complete', true);

    const ecoCard = page.locator('#projects-showcase .project-card', { hasText: 'EcoAhorro Bahía' });
    await ecoCard.hover();
    await expect(ecoCard.locator('.project-hover-preview')).toHaveCSS('opacity', '1');
    await expect(ecoCard.locator('.project-hover-preview img')).toHaveCount(3);
    await expect(ecoCard.locator('.project-hover-preview img').first()).toHaveJSProperty('complete', true);

    // Flip back to Cover spread (Pliego 01) using Previous button
    await page.locator('#prev-spread-btn').click();
    await expect(page.locator('#sobre-mi')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 01 / 04');

    // Toggle terminal drawer via Ctrl + . keyboard shortcut
    await page.keyboard.press('Control+.');
    await expect(page.locator('#terminal-panel')).toBeVisible();
    await page.keyboard.press('Control+.');
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Open and close optional terminal drawer via center hero button
    await page.locator('#open-terminal-hero-btn').click();
    await expect(page.locator('#terminal-panel')).toBeVisible();
    await page.locator('#open-terminal-hero-btn').click();
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Toggle night mode from TopBar icon-only button and language button right after it (same height)
    await expect(page.locator('#toggle-terminal-btn + #toggle-theme-btn')).toBeVisible();
    await expect(page.locator('#toggle-theme-btn + #toggle-lang-btn')).toBeVisible();
    await expect(page.locator('header #toggle-lang-btn')).toBeVisible();
    await expect(page.locator('footer #toggle-lang-btn')).toHaveCount(0);
    const terminalBox = await page.locator('#toggle-terminal-btn').boundingBox();
    const themeBox = await page.locator('#toggle-theme-btn').boundingBox();
    const langBox = await page.locator('header #toggle-lang-btn').boundingBox();
    expect(terminalBox).not.toBeNull();
    expect(themeBox).not.toBeNull();
    expect(langBox).not.toBeNull();
    expect(Math.abs((themeBox?.height ?? 0) - (terminalBox?.height ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((langBox?.height ?? 0) - (terminalBox?.height ?? 0))).toBeLessThanOrEqual(1);

    await expect(page.locator('#toggle-theme-btn')).toHaveText('');
    await expect(page.locator('#toggle-theme-btn')).toHaveAttribute('aria-label', 'Cambiar a modo noche');
    await expect(page.locator('#toggle-theme-btn .theme-moon')).toHaveCSS('opacity', '1');
    await expect(page.locator('#toggle-theme-btn .theme-sun')).toHaveCSS('opacity', '0');
    await page.locator('#toggle-theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#toggle-theme-btn')).toHaveAttribute('aria-label', 'Cambiar a modo día');
    await expect(page.locator('#toggle-theme-btn .theme-sun')).toHaveCSS('opacity', '1');
    await expect(page.locator('#toggle-theme-btn .theme-moon')).toHaveCSS('opacity', '0');
    await page.locator('#toggle-theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('#toggle-theme-btn')).toHaveAttribute('aria-label', 'Cambiar a modo noche');

    // Toggle language ARG (es) <-> UK (en) from TopBar button
    await expect(page.locator('#lang-toggle-code')).toHaveText('ARG');
    await expect(page.locator('#toggle-lang-btn .lang-flag-arg')).toBeVisible();
    await expect(page.locator('#toggle-lang-btn .lang-flag-uk')).toBeHidden();
    await page.locator('#toggle-lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-lang', 'en');
    await expect(page.locator('#lang-toggle-code')).toHaveText('UK');
    await expect(page.locator('#toggle-lang-btn .lang-flag-uk')).toBeVisible();
    await expect(page.locator('#toggle-lang-btn .lang-flag-arg')).toBeHidden();
    await expect(page.locator('#toggle-terminal-btn')).toHaveText('Console');
    await expect(page.locator('#spread-counter')).toHaveText('Spread 01 / 04');
    await expect(page.locator('a[data-go-spread="proyectos"]').first()).toHaveText('Explore projects →');
    await page.locator('#toggle-lang-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-lang', 'es');
    await expect(page.locator('#lang-toggle-code')).toHaveText('ARG');
    await expect(page.locator('#toggle-lang-btn .lang-flag-arg')).toBeVisible();
    await expect(page.locator('#toggle-lang-btn .lang-flag-uk')).toBeHidden();
    await expect(page.locator('#toggle-terminal-btn')).toHaveText('Consola');
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 01 / 04');

    // Open optional terminal drawer via topbar toggle button
    await page.locator('#toggle-terminal-btn').click();
    await expect(page.locator('#terminal-panel')).toBeVisible();

    const commandInput = page.locator('#command-input');

    // Live command keyword highlight while typing & help command output
    await commandInput.fill('help');
    await expect(page.locator('#command-highlight .text-mint')).toHaveText('help');
    await commandInput.press('Enter');
    await expect(page.locator('#terminal-output .text-mint').first()).toHaveText('help');
    await expect(page.locator('#terminal-output')).toContainText('breve descripción');

    // Run whoami and quiensoy commands (with typed animation)
    await commandInput.fill('whoami');
    await expect(page.locator('#command-highlight .text-mint')).toHaveText('whoami');
    await commandInput.press('Enter');
    await expect(page.locator('#terminal-output')).toContainText('Francisco Valentin Recalde');
    await expect(page.locator('#terminal-output')).toContainText('github.com/FranRK');

    await commandInput.fill('quiensoy');
    await commandInput.press('Enter');
    await expect(page.locator('#terminal-output')).toContainText('Ingeniería en Sistemas');

    // Run projects command (/api/github live)
    let githubRateLimited = false;
    const terminalGithubPromise = page.waitForResponse(
      (res) => res.url().includes('/api/github') && res.request().method() === 'GET'
    );
    await commandInput.fill('projects');
    await commandInput.press('Enter');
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
        await expect(page.locator('#terminal-output')).toContainText('sin repositorios públicos.');
      }
    } else {
      githubRateLimited = true;
      const errJson = (await terminalGithubResponse.json()) as { error?: string };
      expect(errJson.error).toBeTruthy();
      await expect(page.locator('#terminal-output')).toContainText('error:');
    }

    // Run open github & open projects portafolio commands
    const githubPopupPromise = page.waitForEvent('popup');
    await commandInput.fill('open github');
    await commandInput.press('Enter');
    const githubPopup = await githubPopupPromise;
    await expect(page.locator('#terminal-output')).toContainText('abriendo https://github.com/FranRK');
    await githubPopup.close();

    const projectPopupPromise = page.waitForEvent('popup');
    await commandInput.fill('open projects portafolio');
    await commandInput.press('Enter');
    const projectPopup = await projectPopupPromise;
    await expect(page.locator('#terminal-output')).toContainText(
      'abriendo https://github.com/FranRK/portafolio'
    );
    await projectPopup.close();

    // Run mode command in console (dark / light / system auto-detection)
    await commandInput.fill('mode dark');
    await expect(page.locator('#command-highlight .text-mint')).toHaveText('mode');
    await commandInput.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#terminal-output')).toContainText('modo nocturno activado');

    await page.emulateMedia({ colorScheme: 'dark' });
    await commandInput.fill('mode light');
    await commandInput.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await commandInput.fill('mode system');
    await commandInput.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#terminal-output')).toContainText('tema automático según sistema (dark)');

    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Run clear command
    await commandInput.fill('clear');
    await commandInput.press('Enter');
    await expect(page.locator('#terminal-output')).toBeEmpty();

    // Close terminal drawer
    await page.locator('#close-terminal-btn').click();
    await expect(page.locator('#terminal-panel')).toBeHidden();

    // Flip to Contacto spread (Pliego 04) and verify custom validation + submit visual contact form (POST /api/contact)
    await page.locator('header a[data-spread-tab="contacto"]').click();
    await expect(page.locator('#contacto')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 04 / 04');

    // Empty submission triggers comic custom validation instead of native browser tooltip
    await page.locator('#visual-submit').click();
    await expect(page.locator('#visual-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#visual-contact-form [data-field-error]')).toHaveCount(3);
    await expect(page.locator('#visual-feedback')).toContainText('Revisá los campos marcados.');

    await page.locator('#visual-name').fill('Fran Test');
    await expect(page.locator('#visual-name')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#visual-contact-form [data-field-error]')).toHaveCount(2);
    await page.locator('#visual-email').fill('fran@example.com');
    await page.locator('#visual-message').fill('Mensaje E2E desde Playwright');
    await expect(page.locator('#visual-contact-form [data-field-error]')).toHaveCount(0);

    const contactResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/contact') && res.request().method() === 'POST'
    );
    await page.locator('#visual-submit').click();
    const contactResponse = await contactResponsePromise;

    expect(contactResponse.status()).toBe(200);
    const contactJson = (await contactResponse.json()) as { ok: boolean };
    expect(contactJson).toEqual({ ok: true });
    await expect(page.locator('#visual-feedback')).toContainText('Mensaje enviado correctamente.');

    // Flip to Proyectos spread and navigate to dedicated project detail pages
    await page.locator('header a[data-spread-tab="proyectos"]').click();
    await expect(page.locator('#proyectos')).toBeVisible();
    await page.locator('#projects-showcase a[href="/proyectos/portafolio"]').first().click();
    await expect(page).toHaveURL(/\/proyectos\/portafolio\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'portafolio' })).toBeVisible();
    await expect(page.locator('header #toggle-lang-btn')).toBeVisible();
    await page.getByRole('link', { name: '← Volver a proyectos' }).click();
    await expect(page).toHaveURL(/\/#proyectos$/);
    await page.locator('#close-wip-btn').click();
    await expect(page.locator('#proyectos')).toBeVisible();

    // Navigate to EcoAhorro detail page by clicking anywhere on its card body (stretched link)
    const ecoSummaryBox = await page
      .locator('#projects-showcase .project-card', { hasText: 'EcoAhorro Bahía' })
      .locator('p')
      .boundingBox();
    expect(ecoSummaryBox).not.toBeNull();
    await page.mouse.click((ecoSummaryBox?.x ?? 0) + 20, (ecoSummaryBox?.y ?? 0) + 12);
    await expect(page).toHaveURL(/\/proyectos\/ecoahorro\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'EcoAhorro Bahía' })).toBeVisible();
    await expect(page.locator('main')).toContainText('Ignacio Tomás Hermida');
    await expect(page.locator('main')).toContainText('Emiliano Sensini Serier');
    await expect(page.locator('main')).toContainText('Abril Valeria Arrutti');
    await expect(page.locator('main')).toContainText('Valentina Payarola');
    await expect(page.locator('main')).toContainText('Manuel Tejada Paronetto');
    const ecoLogo = page.locator('main header img');
    await expect(ecoLogo).toBeVisible();
    await expect(ecoLogo).toHaveJSProperty('complete', true);
    const ecoShots = page.locator('main figure img');
    await expect(ecoShots).toHaveCount(3);
    await expect(ecoShots.first()).toHaveJSProperty('complete', true);
    await page.getByRole('link', { name: '← Volver a proyectos' }).click();
    await expect(page).toHaveURL(/\/#proyectos$/);
    await page.locator('#close-wip-btn').click();

    // Navigate to MarioBros-UNS detail page and verify pixel-art app logo
    await page.locator('#projects-showcase a[href="/proyectos/mariobros-uns"]').first().click();
    await expect(page).toHaveURL(/\/proyectos\/mariobros-uns\/?$/);
    const marioLogo = page.locator('main header img');
    await expect(marioLogo).toBeVisible();
    await expect(marioLogo).toHaveJSProperty('complete', true);
    await page.getByRole('link', { name: '← Volver a proyectos' }).click();
    await expect(page).toHaveURL(/\/#proyectos$/);
    await page.locator('#close-wip-btn').click();

    // Navigate to RepairDash detail page by clicking on its card body and verify logo, authors with implemented apps, ecosystem repos and screenshots
    const repairCardP = page
      .locator('#projects-showcase .project-card', { hasText: 'RepairDash · Feedback App' })
      .locator('p');
    await repairCardP.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const repairSummaryBox = await repairCardP.boundingBox();
    expect(repairSummaryBox).not.toBeNull();
    await page.mouse.click((repairSummaryBox?.x ?? 0) + 20, (repairSummaryBox?.y ?? 0) + 12);
    await expect(page).toHaveURL(/\/proyectos\/repairdash\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'RepairDash · Feedback App' })).toBeVisible();
    const repairLogo = page.locator('main header img');
    await expect(repairLogo).toBeVisible();
    await expect(repairLogo).toHaveJSProperty('complete', true);
    await expect(page.locator('main')).toContainText('Francisco Valentín Recalde');
    await expect(page.locator('main')).toContainText('Feedback App');
    await expect(page.locator('main')).toContainText('Manuel Tejada Paronetto');
    await expect(page.locator('main')).toContainText('Driver App');
    await expect(page.locator('main')).toContainText('Luca David Fueyo');
    await expect(page.locator('main')).toContainText('Rider App');
    await expect(page.locator('main')).toContainText('David Felder');
    await expect(page.locator('main')).toContainText('Payments App');
    await expect(page.locator('main')).toContainText('Valentina Payarola');
    await expect(page.locator('main')).toContainText('Promotions App');
    await expect(page.locator('main a[href*="etapa-1-repairdash"]')).toBeVisible();
    await expect(page.locator('main a[href*="etapa-3-control-plane-repairdash"]')).toBeVisible();
    await expect(page.locator('main a[href*="etapa-3-analytics-dashboard-repairdash"]')).toBeVisible();
    const repairShots = page.locator('main figure img');
    await expect(repairShots).toHaveCount(3);
    await expect(repairShots.first()).toHaveJSProperty('complete', true);
    await page.getByRole('link', { name: '← Volver a proyectos' }).click();
    await expect(page).toHaveURL(/\/#proyectos$/);

    const unexpectedConsoleErrors = githubRateLimited
      ? consoleErrors.filter((msg) => !msg.includes('status of 502'))
      : consoleErrors;

    expect(unexpectedConsoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(requestFailures).toEqual([]);
  });

  test('supports ebook-style horizontal touch swipe between spreads on mobile', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    async function touchSwipe(startX: number, endX: number, y: number, steps = 8): Promise<void> {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: startX, y, id: 1 }]
      });
      for (let i = 1; i <= steps; i++) {
        const x = Math.round(startX + ((endX - startX) * i) / steps);
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y, id: 1 }]
        });
        await page.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: []
      });
    }

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('#wip-modal')).toBeVisible();
    await page.locator('#close-wip-btn').tap();
    await expect(page.locator('#wip-modal')).toBeHidden();

    await expect(page.locator('#spread-counter')).toHaveText('Pliego 01 / 04');
    await expect(page.locator('[data-i18n="bottom.mobileHint"]')).toBeVisible();
    await expect(page.locator('#sobre-mi')).toBeVisible();

    // Swipe left (Cover -> Proyectos)
    await touchSwipe(320, 120, 420);
    await expect(page.locator('#proyectos')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 02 / 04');

    // Swipe left directly over a clickable project card (Proyectos -> Stack without opening detail page)
    await touchSwipe(320, 120, 320);
    await expect(page.locator('#stack')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 03 / 04');
    await expect(page).toHaveURL(/\/#stack$/);

    // Tiny swipe (< threshold) should snap back without turning the page
    await touchSwipe(220, 185, 420, 10);
    await expect(page.locator('#stack')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 03 / 04');

    // Swipe right (Stack -> Proyectos)
    await touchSwipe(70, 270, 420);
    await expect(page.locator('#proyectos')).toBeVisible();
    await expect(page.locator('#spread-counter')).toHaveText('Pliego 02 / 04');

    await context.close();
  });
});
