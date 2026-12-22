import { expect, test, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { generateCodeChallenge } from 'better-auth/oauth2';
import { cloudFixture } from '../scripts/cloud-fixture.mjs';

async function navigate(page: Page, name: string) {
  const open = page.getByRole('button', { name: 'Open navigation' });
  if (await open.isVisible()) await open.click();
  await page.getByRole('button', { name, exact: true }).first().click();
}

test('sign in on two devices, sync a routine, sign out and approve MCP access', async ({ page, browser }, info) => {
  test.setTimeout(100_000);
  const fixture = await cloudFixture();
  const { origin } = fixture;
  const email = 'test@example.com';
  const password = randomBytes(18).toString('hex');
  const other = await browser.newPage();
  async function credentials(target: Page) {
    await target.getByLabel('Email').fill(email);
    await target.getByLabel('Password', { exact: false }).fill(password);
  }
  async function screenshot(name: string) {
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true });
  }
  try {
    await fixture.start();
    const noJS = await browser.newPage({ javaScriptEnabled: false });
    await noJS.goto(origin + '/sign-in', { waitUntil: 'domcontentloaded' });
    await expect(noJS.locator('form')).toHaveAttribute('method', 'post');
    await expect(noJS.getByLabel('Password')).toBeDisabled();
    await expect(noJS.getByRole('button', { name: 'Sign in', exact: true })).toBeDisabled();
    await noJS.close();
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await screenshot('sign-in');
    await page.getByRole('button', { name: /New to Trainetic/ }).click();
    await page.getByLabel('Name', { exact: true }).fill('River');
    await credentials(page);
    await page.getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Let’s get moving');
    await other.goto(origin, { waitUntil: 'domcontentloaded' });
    await credentials(other);
    await other.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(other.getByRole('heading', { level: 1 })).toContainText('Let’s get moving');
    await navigate(other, 'Routines');
    await navigate(page, 'Routines');
    await page.getByRole('button', { name: 'New routine' }).click();
    await page.getByLabel('Routine name').fill('On the road');
    await page.getByRole('button', { name: 'Add exercise', exact: true }).click();
    await page.getByRole('button', { name: /^Squat Legs/ }).click();
    await page.getByRole('button', { name: 'Add exercises' }).click();
    await page.getByRole('button', { name: 'Save routine' }).click();
    await expect(page.getByText('On the road')).toBeVisible();
    await other.getByRole('button', { name: 'Refresh cloud data' }).click();
    await expect(other.getByText('On the road')).toBeVisible();
    await navigate(page, 'Sign out');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    const registration = await page.request.post(origin + '/api/auth/oauth2/register', { data: {
      client_name: 'Local test client', redirect_uris: ['http://127.0.0.1:31770/callback'],
      token_endpoint_auth_method: 'none', grant_types: ['authorization_code'], response_types: ['code'],
      scope: 'training:read training:write',
    } });
    expect(registration.ok()).toBeTruthy();
    const { client_id } = await registration.json();
    const params = new URLSearchParams({
      client_id, scope: 'training:read training:write', resource: origin + '/api/mcp', response_type: 'code',
      state: 'browser', redirect_uri: 'http://127.0.0.1:31770/callback', code_challenge_method: 'S256',
      code_challenge: await generateCodeChallenge(randomBytes(48).toString('base64url')),
    });
    await page.route('http://127.0.0.1:31770/callback**', route => route.fulfill({ body: 'Connected' }));
    await page.goto(origin + '/api/auth/oauth2/authorize?' + params, { waitUntil: 'domcontentloaded' });
    await credentials(page);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Connect an assistant?' })).toBeVisible();
    await expect(page.getByText(/Create and change records/)).toBeVisible();
    await expect(page.getByRole('checkbox')).not.toBeChecked();
    await page.waitForLoadState('load');
    await screenshot('consent');
    await page.getByRole('button', { name: 'Allow access' }).click();
    await expect(page).toHaveURL(/callback\?.*code=/);
    await navigate(other, 'Connected assistants');
    await expect(other.getByText('Read only', { exact: true })).toBeVisible();
    other.once('dialog', prompt => prompt.accept());
    await other.getByRole('button', { name: 'Disconnect', exact: true }).click();
    await expect(other.getByText('No assistants connected.')).toBeVisible();
  } finally {
    await other.close();
    await fixture.close();
  }
});
