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
  await page.getByLabel('Set 1 rep target').fill('8-12');
  await page.getByLabel('Set 1 type').selectOption('warmup');
  await page.getByLabel('Set 2 type').selectOption('failure');
  await page.getByLabel('Set 3 type').selectOption('drop');
  await page.getByLabel('Rest seconds').fill('90');
  await button('Save routine').click();
  const record = page.getByRole('listitem').filter({ hasText: name });
  await record.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByLabel('Workout name')).toHaveValue(name);
  await expect(page.getByLabel('Set 1 reps')).toHaveAttribute('placeholder', '8-12');
  await expect(page.getByLabel('Set 1 type')).toHaveValue('warmup');
  await page.getByLabel('Set 1 weight kg').fill('42.5');
  await page.getByLabel('Set 1 reps').fill('10');
  await page.getByLabel('Complete set 1').check();
  await expect(page.getByRole('timer', { name: 'Rest time' })).toBeVisible();
  await button('Skip').click();
  await page.getByLabel('Set 2 weight kg').fill('50');
  await page.getByLabel('Set 2 reps').fill('8');
  await page.getByLabel('Complete set 2').check();
  await button('Add set').click();
  await expect(page.getByText('2 / 4 sets')).toBeVisible();
  await button('Remove set 4').click();
  await page.getByLabel('Duration in minutes').fill('36');
  await checkWidth(page);
  await button('Save for later').click();
  await expect(record).toContainText('In progress');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Let’s get moving');
  await navigate(page, 'History');
  await record.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByLabel('Set 1 weight kg')).toHaveValue('42.5');
  await expect(page.getByLabel('Set 2 weight kg')).toHaveValue('50');
  await expect(page.getByLabel('Set 2 type')).toHaveValue('failure');
  await expect(page.getByLabel('Set 3 type')).toHaveValue('drop');
  await expect(page.getByLabel('Complete set 2')).toBeChecked();
  await expect(page.getByLabel('Complete set 3')).not.toBeChecked();
  await expect(page.getByRole('timer', { name: 'Rest time' })).toBeVisible();
  await button('Finish workout').click();
  await expect(record).toContainText('Completed');
  await checkWidth(page);
  await navigate(page, 'Routines');
  await record.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByLabel('Complete set 1')).not.toBeChecked();
  await page.getByRole('button', { name: /Copy previous set 1, 42.5 kg/ }).click();
  await expect(page.getByLabel('Set 1 reps')).toHaveValue('10');
  await expect(page.getByLabel('Set 1 weight kg')).toHaveValue('42.5');
  await expect(page.getByRole('button', { name: /Copy previous set 3/ })).toHaveCount(0);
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

test('reorder a superset, time a round, pause, and restore its order', async ({ page }, info) => {
  const name = `Paired sets ${info.project.name}`;
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const row = (name: string) => page.getByRole('article', { name });
  await page.clock.install();
  await button('Log a workout').click();
  await page.getByLabel('Workout name').fill(name);
  await button('Add exercise').click();
  const picker = page.getByRole('dialog');
  for (const exercise of ['Squat', 'Deadlift', 'Running']) {
    await picker.getByRole('button', { name: new RegExp('^' + exercise) }).click();
  }
  await button('Add exercises').click();
  await button('Move Running up').click();
  await expect(page.getByRole('article').nth(1)).toHaveAccessibleName('Running');
  await button('Move Running down').click();
  await button('Superset with Deadlift').click();
  await button('Move superset down').click();
  await expect(page.getByRole('article').first()).toHaveAccessibleName('Running');
  await row('Running').getByLabel('Distance km').fill('2.6');
  await row('Squat').getByLabel('Complete set 1').check();
  const rest = page.getByRole('timer', { name: 'Rest time' });
  await expect(rest).toHaveCount(0);
  await row('Deadlift').getByLabel('Rest seconds').fill('30');
  await row('Deadlift').getByLabel('Complete set 1').check();
  await expect(rest).toBeVisible();
  await row('Squat').getByLabel('Complete set 1').uncheck();
  await expect(rest).toHaveCount(0);
  await row('Squat').getByLabel('Rest seconds').fill('30');
  await row('Squat').getByLabel('Complete set 1').check();
  await expect(rest).toBeVisible();
  await button('Pause workout timer').click();
  const remaining = await rest.innerText();
  const elapsed = page.getByRole('timer', { name: 'Workout time' });
  const paused = await elapsed.innerText();
  await page.clock.fastForward(60_000);
  await expect(elapsed).toHaveText(paused);
  await expect(rest).toHaveText(remaining);
  await button('+15s').click();
  await expect(rest).not.toHaveText(remaining);
  await checkWidth(page);
  await button('Resume workout timer').click();
  await page.clock.fastForward(65_000);
  await expect(page.getByText('Rest complete')).toBeVisible();
  await expect(elapsed).not.toHaveText(paused);
  await button('Done').click();
  await row('Squat').getByLabel('Complete set 1').uncheck();
  await row('Squat').getByLabel('Rest seconds').fill('0');
  await row('Squat').getByLabel('Complete set 1').check();
  await expect(rest).toHaveCount(0);
  await button('Save for later').click();
  await page.getByRole('listitem').filter({ hasText: name }).getByRole('button', { name: 'Resume' }).click();
  await expect(row('Running').getByLabel('Distance km')).toHaveValue('2.6');
  await expect(page.getByRole('article').nth(1)).toHaveAccessibleName('Squat');
  await button('Unlink from Deadlift').click();
  await expect(button('Move Deadlift up')).toBeEnabled();
  await checkWidth(page);
});
