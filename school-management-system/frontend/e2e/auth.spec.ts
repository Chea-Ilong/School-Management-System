import { expect, test } from '@playwright/test';

const credentials = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL || 'admin@school.local',
    password: process.env.E2E_ADMIN_PASSWORD || 'Admin123!'
  },
  teacher: {
    email: process.env.E2E_TEACHER_EMAIL || 'teacher@school.local',
    password: process.env.E2E_TEACHER_PASSWORD || 'Teacher123!'
  },
  student: {
    email: process.env.E2E_STUDENT_EMAIL || 'student@school.local',
    password: process.env.E2E_STUDENT_PASSWORD || 'Student123!'
  }
};

async function login(page, email: string, password: string) {
  await page.goto('/auth/login');
  await page.locator('input[formcontrolname="email"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
}

test('admin can sign in and reach the admin workspace', async ({ page }) => {
  await login(page, credentials.admin.email, credentials.admin.password);

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Users' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Calendar' })).toBeVisible();

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page).toHaveURL(/\/admin\/calendar$/);
  await expect(page.getByRole('heading', { name: 'Calendar & Timetable' })).toBeVisible();
});

test('teacher can sign in and reach teaching tools', async ({ page }) => {
  await login(page, credentials.teacher.email, credentials.teacher.password);

  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByRole('heading', { name: 'Teacher Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Assignments' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Quizzes' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Materials' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Calendar' })).toBeVisible();

  await page.getByRole('link', { name: 'Quizzes' }).click();
  await expect(page).toHaveURL(/\/teacher\/quizzes$/);
  await expect(page.getByRole('heading', { name: 'Quizzes' })).toBeVisible();

  await page.getByRole('link', { name: 'Materials' }).click();
  await expect(page).toHaveURL(/\/teacher\/materials$/);
  await expect(page.getByRole('heading', { name: 'Course Materials' })).toBeVisible();

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page).toHaveURL(/\/teacher\/calendar$/);
  await expect(page.getByRole('heading', { name: 'Calendar & Timetable' })).toBeVisible();
});

test('student can sign in and reach learning tools', async ({ page }) => {
  await login(page, credentials.student.email, credentials.student.password);

  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole('heading', { name: 'Student Dashboard' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'My Assignments' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Quizzes' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Materials' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Calendar' })).toBeVisible();

  await page.getByRole('link', { name: 'My Assignments' }).click();
  await expect(page).toHaveURL(/\/student\/my-assignments$/);
  await expect(page.getByRole('heading', { name: 'My Assignments' })).toBeVisible();

  await page.getByRole('link', { name: 'Quizzes' }).click();
  await expect(page).toHaveURL(/\/student\/quizzes$/);
  await expect(page.getByRole('heading', { name: 'Quizzes' })).toBeVisible();

  await page.getByRole('link', { name: 'Materials' }).click();
  await expect(page).toHaveURL(/\/student\/materials$/);
  await expect(page.getByRole('heading', { name: 'Course Materials' })).toBeVisible();

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page).toHaveURL(/\/student\/calendar$/);
  await expect(page.getByRole('heading', { name: 'Calendar & Timetable' })).toBeVisible();
});
