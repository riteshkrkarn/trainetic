import { expect, test, type Page } from '@playwright/test';

async function navigate(page: Page, name: string) {
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
}

async function checkWidth(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Let’s get moving');
  await checkWidth(page);
});

test('build a routine, filter and select exercises, then resume and finish a workout', async ({ page }, info) => {
  const name = `Push day ${info.project.name}`;
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await navigate(page, 'Routines');
  await button('New routine').click();
  await button('Save routine').click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Add a name');
  await page.getByLabel('Routine name').fill(name);
  await button('Add exercise').click();

  const picker = page.getByRole('dialog', { name: 'Find your movement' });
  await expect(picker.getByLabel('Search exercises')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('Add exercise')).toBeFocused();
  await button('Add exercise').click();
  await expect(button('Add exercises')).toBeDisabled();
  await picker.getByLabel('Muscle group').selectOption({ label: 'Chest' });
  await picker.getByLabel('Equipment').selectOption({ label: 'Barbell' });
  await picker.getByLabel('Activity type').selectOption({ label: 'Cardio' });
  await expect(picker.getByText(/No matching exercises/)).toBeVisible();
  await picker.getByLabel('Activity type').selectOption({ label: 'Strength' });
  await picker.getByRole('button', { name: /Bench press/ }).click();
  await picker.getByLabel('Equipment').selectOption({ label: 'Bodyweight' });
  await picker.getByRole('button', { name: /Push-up/ }).click();
  await expect(picker.getByText('2 selected')).toBeVisible();
  await checkWidth(page);
  await button('Add exercises').click();

  await expect(page.getByRole('article')).toHaveCount(2);
  await button('Remove Push-up').click();
  await page.getByLabel('Rep target').fill('8-12');
  await page.getByLabel('Rest seconds').fill('90');
  await button('Save routine').click();
  const record = page.getByRole('listitem').filter({ hasText: name });
  await record.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByLabel('Workout name')).toHaveValue(name);
  await expect(page.getByLabel('Reps per set')).toHaveValue('8-12');
  await page.getByLabel('Weight kg').fill('42.5');
  await page.getByLabel('Duration in minutes').fill('36');
  await checkWidth(page);
  await button('Save for later').click();
  await expect(record).toContainText('In progress');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Let’s get moving');
  await navigate(page, 'History');
  await record.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByLabel('Weight kg')).toHaveValue('42.5');
  await button('Finish workout').click();
  await expect(record).toContainText('Completed');
  await checkWidth(page);
});

test('create and find a custom exercise in the library', async ({ page }, info) => {
  const name = `Tempo squat ${info.project.name}`;
  await navigate(page, 'Exercises');
  await page.getByRole('button', { name: 'Custom exercise' }).click();
  const form = page.getByRole('dialog', { name: 'Custom exercise' });
  await form.getByLabel('Name').fill(name);
  await form.getByLabel('Muscle group').fill('Legs');
  await form.getByLabel('Equipment').fill('Barbell');
  await form.getByRole('button', { name: 'Save exercise' }).click();
  await expect(form).toBeHidden();

  await page.getByLabel('Search exercises').fill(name.toUpperCase());
  await page.getByLabel('Muscle group').selectOption({ label: 'Legs' });
  await page.getByLabel('Equipment').selectOption({ label: 'Barbell' });
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('listitem')).toContainText(name);
  await checkWidth(page);
});
