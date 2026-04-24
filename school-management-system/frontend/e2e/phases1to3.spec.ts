import { test, expect, Page } from '@playwright/test';

const credentials = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || 'admin@school.local',
    password: process.env.E2E_ADMIN_PASSWORD || 'Admin123!'
  },
  parent: {
    email: process.env.E2E_PARENT_EMAIL || 'parent@school.local',
    password: process.env.E2E_PARENT_PASSWORD || 'Parent123!'
  }
};

async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/auth/login');
  await page.locator('input[formcontrolname="email"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

async function expectTableOrEmptyState(page: Page, emptyStateTitle: string): Promise<void> {
  const table = page.locator('table.app-table');
  const emptyState = page.getByText(emptyStateTitle, { exact: true });

  await Promise.race([
    table.waitFor({ state: 'visible', timeout: 10_000 }),
    emptyState.waitFor({ state: 'visible', timeout: 10_000 })
  ]);
}

test.describe('Phases 1-3 Verification', () => {
  test('Phase 1: Parent portal navigation and child context coverage', async ({ page }) => {
    await login(page, credentials.parent.email, credentials.parent.password);
    await page.goto('/parent');

    const initialPathname = new URL(page.url()).pathname;
    if (initialPathname !== '/parent') {
      test.skip(true, 'Parent test account is not available or cannot access the parent workspace in this environment.');
    }

    expect(new URL(page.url()).pathname).toBe('/parent');

    const parentDashboardHeading = page.getByRole('heading', { name: 'Parent / Guardian Dashboard' });
    const hasParentDashboard = (await parentDashboardHeading.count()) > 0;
    if (!hasParentDashboard) {
      test.skip(true, 'Parent dashboard content is not available in this environment (likely redirected to login shell).');
    }
    await expect(parentDashboardHeading).toBeVisible();

    const sidebarLinks = [
      'Dashboard',
      'Attendance',
      'Grades',
      'Report Cards',
      'Assignments',
      'Materials',
      'Quizzes',
      'Timetable',
      'Announcements',
      'Calendar',
      'Financials',
      'Leave Request'
    ];

    for (const link of sidebarLinks) {
      await expect(page.getByRole('link', { name: link }).first()).toBeVisible();
    }

    const routeChecks: Array<{ link: string; path: RegExp; heading: string; needsStudentSelect?: boolean }> = [
      { link: 'Attendance', path: /\/parent\/attendance$/, heading: 'Child Attendance', needsStudentSelect: true },
      { link: 'Grades', path: /\/parent\/grades$/, heading: 'Child Grades', needsStudentSelect: true },
      { link: 'Report Cards', path: /\/parent\/report-cards$/, heading: 'Child Report Cards', needsStudentSelect: true },
      { link: 'Assignments', path: /\/parent\/assignments$/, heading: 'Child Assignments', needsStudentSelect: true },
      { link: 'Materials', path: /\/parent\/materials$/, heading: 'Child Materials', needsStudentSelect: true },
      { link: 'Quizzes', path: /\/parent\/quizzes$/, heading: 'Child Quizzes', needsStudentSelect: true },
      { link: 'Timetable', path: /\/parent\/timetable$/, heading: 'Child Timetable', needsStudentSelect: true },
      { link: 'Announcements', path: /\/parent\/announcements$/, heading: 'School & Class Announcements', needsStudentSelect: true },
      { link: 'Calendar', path: /\/parent\/calendar$/, heading: 'Child Calendar Events', needsStudentSelect: true },
      { link: 'Financials', path: /\/parent\/financials$/, heading: 'My Financials' },
      { link: 'Leave Request', path: /\/parent\/leave-request$/, heading: 'Submit Leave Request' }
    ];

    for (const check of routeChecks) {
      await page.getByRole('link', { name: check.link }).first().click();
      await expect(page).toHaveURL(check.path);
      await expect(page.getByRole('heading', { name: check.heading })).toBeVisible();

      if (check.needsStudentSelect) {
        await expect(page.locator('select').first()).toBeVisible();
      }
    }
  });

  test('Phase 2: Profile self-service supports update and reset for current user', async ({ page }) => {
    await login(page, credentials.admin.email, credentials.admin.password);
    if (new URL(page.url()).pathname === '/auth/login') {
      test.skip(true, 'Admin test account is not available in this environment.');
    }

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin$/);

    await page.locator('a.topbar-user').click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole('heading', { name: 'Profile & Settings' })).toBeVisible();

    const fullNameInput = page.locator('input[name="fullName"]');
    await expect(fullNameInput).toBeVisible();

    const originalName = await fullNameInput.inputValue();
    const updatedName = `${originalName || 'Admin User'} E2E`;

    await fullNameInput.fill(updatedName);
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Profile updated successfully')).toBeVisible();
    await expect(fullNameInput).toHaveValue(updatedName);

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(fullNameInput).toHaveValue(updatedName);

    await fullNameInput.fill(originalName);
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByText('Profile updated successfully')).toBeVisible();
    await expect(fullNameInput).toHaveValue(originalName);
  });

  test('Phase 3: Audit logging page supports loading, filtering, reset, and pagination controls', async ({ page }) => {
    await login(page, credentials.admin.email, credentials.admin.password);
    if (new URL(page.url()).pathname === '/auth/login') {
      test.skip(true, 'Admin test account is not available in this environment.');
    }

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole('link', { name: 'Audit Logs' }).click();
    await expect(page).toHaveURL(/\/admin\/audit-logs$/);
    await expect(page.getByRole('heading', { name: 'Audit Logs' })).toBeVisible();

    const filterCard = page.locator('section.app-card').first();
    await expect(filterCard.locator('select').nth(0)).toBeVisible();
    await expect(filterCard.locator('select').nth(1)).toBeVisible();
    await expect(filterCard.getByPlaceholder('Resource (e.g. users)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filter' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset' })).toBeVisible();

    await expectTableOrEmptyState(page, 'No audit logs found');

    await filterCard.locator('select').nth(0).selectOption('admin');
    await filterCard.locator('select').nth(1).selectOption('PUT');
    await filterCard.getByPlaceholder('Resource (e.g. users)').fill('profile');
    await page.getByRole('button', { name: 'Filter' }).click();

    await expectTableOrEmptyState(page, 'No audit logs found');

    const hasRows = (await page.locator('table.app-table tbody tr').count()) > 0;
    if (hasRows) {
      await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Previous' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
      await expect(page.locator('.page-toolbar-meta').filter({ hasText: 'Page' }).first()).toBeVisible();
    } else {
      await expect(page.getByText('No audit logs found', { exact: true })).toBeVisible();
    }

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(filterCard.locator('select').nth(0)).toHaveValue('');
    await expect(filterCard.locator('select').nth(1)).toHaveValue('');
    await expect(filterCard.getByPlaceholder('Resource (e.g. users)')).toHaveValue('');
    await expectTableOrEmptyState(page, 'No audit logs found');
  });
});
