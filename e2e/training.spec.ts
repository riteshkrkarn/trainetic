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
  await picker.getByRole('button', { name: /^Bench press Chest/ }).click();
  await picker.getByLabel('Equipment').selectOption({ label: 'Bodyweight' });
  await picker.getByRole('button', { name: /^Push-up Chest/ }).click();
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

test('open a guide from the catalog and keep selections in the nested picker', async ({ page }) => {
  await navigate(page, 'Exercises');
  await page.getByLabel('Search exercises').fill('barbell squat');
  await page.getByRole('button', { name: /^Squat Legs/ }).click();
  const guide = page.getByRole('dialog', { name: 'Squat' });
  await expect(guide.getByRole('listitem').first()).toBeVisible();
  await expect(guide.getByText('Quadriceps', { exact: true })).toBeVisible();
  await checkWidth(page);
  await page.keyboard.press('Escape');
  await navigate(page, 'Log workout');
  await page.getByRole('button', { name: 'Add exercise', exact: true }).click();
  const picker = page.getByRole('dialog', { name: 'Find your movement' });
  await picker.getByRole('button', { name: /^Squat Legs/ }).click();
  await picker.getByRole('button', { name: 'Guide for Squat', exact: true }).click();
  await expect(guide.getByRole('listitem').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(picker.getByText('1 selected')).toBeVisible();
  await picker.getByRole('button', { name: /Show more/ }).click();
  await expect(picker.getByRole('listitem')).toHaveCount(48);
  await picker.getByRole('button', { name: 'Add exercises' }).click();
  await expect(page.getByRole('article', { name: 'Squat' })).toBeVisible();
});

test('explore training trends, records, muscle groups and calendar workouts', async ({ page, request }, info) => {
  const name = 'Test press ' + info.project.name;
  const workout = 'Record session ' + info.project.name;
  await request.post('/api/workouts', { data: {
    name: 'Earlier session', date: '2029-12-31', status: 'completed',
    exercises: [{ name, sets: 1, reps: 5, weight: 20 }],
  } });
  const response = await request.post('/api/workouts', { data: {
    name: workout, date: '2030-01-10', status: 'completed', duration: 45,
    exercises: [{ name, sets: 3, reps: '6, 8, 10', weight: 25 }, { name: 'Squat', sets: 2, reps: 8, weight: 30 }],
  } });
  expect(response.ok()).toBeTruthy();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'View progress' }).click();
  await expect(page.getByRole('heading', { name: 'January 2030' })).toBeVisible();
  await page.getByLabel('Filter progress by exercise').selectOption({ label: name });
  await expect(page.getByRole('button', { name: 'January 2030, 600 kg' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Training insights' })).toContainText('600 kg lifted, compared with 100 in December 2029');
  await page.getByRole('button', { name: /Working sets/ }).click();
  await expect(page.getByRole('button', { name: 'January 2030, 3 sets' })).toBeVisible();
  const records = page.getByRole('region', { name: 'Personal records' });
  await expect(records).toContainText('25 kg');
  await expect(records).toContainText('10 reps');
  await expect(records).toContainText('600 kg');
  await checkWidth(page);
  await page.getByRole('button', { name: 'Previous month' }).click();
  await expect(page.getByRole('heading', { name: 'December 2029' })).toBeVisible();
  await page.getByRole('button', { name: 'Next month' }).click();
  await page.getByLabel('Filter progress by exercise').selectOption({ label: 'Squat' });
  await expect(page.getByRole('button', { name: /Quadriceps/ })).toBeVisible();
  await page.getByRole('button', { name: /2030-01-10/ }).click();
  await page.getByRole('button', { name: workout }).click();
  await expect(page.getByLabel('Workout name')).toHaveValue(workout);
  await navigate(page, 'History');
  await page.getByRole('listitem').filter({ hasText: workout }).getByRole('button', { name: 'Analyze' }).click();
  const analysis = page.getByRole('dialog', { name: 'Workout analysis' });
  await expect(analysis).toContainText('+500 kg lifted');
  await expect(analysis).toContainText('3 sets · 24 reps · 600 kg lifted');
  await checkWidth(page);
  await page.keyboard.press('Escape');
  await expect(analysis).toBeHidden();
});

test('preview a local plan, skip a movement and edit before saving', async ({ page, request }, info) => {
  const name = 'Home legs ' + info.project.name;
  const before = await (await request.get('/api/routines')).json();
  await navigate(page, 'Routines');
  await page.getByRole('button', { name: 'Suggest routine' }).click();
  const planner = page.getByRole('dialog', { name: 'Suggest a routine' });
  await planner.getByLabel('Equipment').selectOption('bodyweight');
  await planner.getByLabel('Goal').selectOption('muscle');
  await planner.getByLabel('Focus').selectOption('lower');
  await planner.getByRole('button', { name: '15', exact: true }).click();
  await expect(planner.getByRole('listitem')).toHaveCount(3);
  await planner.getByRole('button', { name: 'Skip Bodyweight Squat' }).click();
  await expect(planner.getByText('Bodyweight Squat')).toHaveCount(0);
  await planner.getByRole('button', { name: 'Reset skips' }).click();
  await expect(planner.getByText('Bodyweight Squat')).toBeVisible();
  await checkWidth(page);
  await planner.getByRole('button', { name: 'Review & edit' }).click();
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.getByLabel('Set 1 rep target').first()).toHaveValue('8-12');
  expect(await (await request.get('/api/routines')).json()).toEqual(before);
  await page.getByLabel('Routine name').fill(name);
  await page.getByRole('button', { name: 'Save routine' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name })).toContainText('3 exercises');
});

test('review, cancel, accept or dismiss assistant suggestions', async ({ page, request }, info) => {
  const name = 'Assistant day ' + info.project.name;
  const proposal = { name, reason: 'Time for a short session', exercises: [{ name: 'Push-up', sets: 2, reps: 8 }] };
  expect((await request.post('/api/proposals', { data: proposal })).ok()).toBeTruthy();
  await navigate(page, 'Routines');
  const suggestions = page.getByRole('region', { name: 'Assistant suggestions' });
  const review = suggestions.getByRole('button', { name: 'Review' });
  await expect(suggestions).toContainText(proposal.reason);
  await checkWidth(page);
  await review.click();
  await expect(page.getByLabel('Routine name')).toHaveValue(name);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await review.click();
  await page.getByLabel('Routine name').fill(name + ' edited');
  await page.getByRole('button', { name: 'Save routine' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: name + ' edited' })).toContainText('1 exercise');
  expect(await (await request.get('/api/proposals')).json()).toEqual([]);
  expect((await request.post('/api/proposals', { data: proposal })).ok()).toBeTruthy();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  page.once('dialog', dialog => dialog.accept());
  await suggestions.getByRole('button', { name: 'Dismiss ' + name }).click();
  await expect(suggestions).toBeHidden();
  expect(await (await request.get('/api/proposals')).json()).toEqual([]);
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
    await picker.getByRole('button', { name: new RegExp('^' + exercise + ' (Legs|Back|Cardio)') }).click();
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
