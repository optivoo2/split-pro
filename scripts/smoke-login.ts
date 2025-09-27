/*
 * Playwright smoke test for local login flow (dev only)
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 pnpm tsx scripts/smoke-login.ts
 */
import { chromium } from 'playwright';

async function main() {
  const base = process.env.BASE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const email = process.env.TEST_EMAIL || 'e2e.dev+1@example.local';

  console.log(`[Smoke] Using base URL: ${base}`);
  console.log(`[Smoke] Using email: ${email}`);

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  // 1) Dev login via API (sets NextAuth cookie) and redirect to /balances
  const devLoginUrl = `${base}/api/dev/login?email=${encodeURIComponent(email)}&name=${encodeURIComponent(
    'E2E Dev',
  )}&redirect=${encodeURIComponent('/balances')}`;

  console.log('[Smoke] Navigating to dev-login endpoint...');
  await page.goto(devLoginUrl, { waitUntil: 'load' });

  // 2) Accept either balances or onboarding as landing page
  const expectedPaths = ['/balances', '/onboarding'];
  const url = new URL(page.url());
  console.log(`[Smoke] Landed at: ${url.pathname}`);

  if (!expectedPaths.includes(url.pathname)) {
    // If redirect didn't happen yet, navigate explicitly
    await page.goto(`${base}/balances`, { waitUntil: 'load' });
  }

  // 3) Verify we see a known element
  const balancesMarker = page.getByText('Saldos'); // navigation.balances in PT
  const onboardingMarker = page.getByText('Configurar recebimentos');

  const winner = await Promise.race([
    balancesMarker.waitFor({ state: 'visible', timeout: 5000 }).then(() => 'balances'),
    onboardingMarker.waitFor({ state: 'visible', timeout: 5000 }).then(() => 'onboarding'),
  ]).catch(() => 'none');

  await page.screenshot({ path: '.playwright-mcp/e2e-login.png', fullPage: true });

  await browser.close();

  if (winner === 'none') {
    throw new Error('Neither Balances nor Onboarding screen appeared');
  }

  console.log(`[Smoke] OK: reached ${winner} screen.`);
}

main().catch((err) => {
  console.error('[Smoke] FAILED', err);
  process.exit(1);
});

