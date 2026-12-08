import { test, expect } from '@playwright/test';

for (const path of ['/', '/login', '/register', '/forgot-password', '/check-email', '/help', '/privacy']) {
  test('public page renders without horizontal overflow: ' + path, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);
  });
}
for (const path of ['/dashboard', '/history', '/profile/vehicles', '/notifications', '/admin']) {
  test('signed-out visitor is redirected to login: ' + path, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Đăng nhập tài khoản' })).toBeVisible();
  });
}
test('invalid callback stays on the website and reports the failed exchange', async ({ page }) => {
  await page.goto('/auth/callback?next=//external.invalid');
  await expect(page).toHaveURL(/\/login\?error=auth-callback-failed$/);
});
test('non-student signup is rejected locally before contacting Auth', async ({ page }) => {
  await page.goto('/register');
  await page.getByPlaceholder('Nguyễn Văn A').fill('Sinh viên thử nghiệm');
  await page.getByPlaceholder('0901234567').fill('0901234567');
  await page.locator('input[type=email]').fill('example@gmail.com');
  let posts = 0;
  page.on('request', request => { if (request.method() === 'POST') posts++; });
  await page.locator('button[type=submit]').click();
  await expect(page.getByText(/Vui lòng sử dụng Email sinh viên/)).toBeVisible();
  expect(posts).toBe(0);
});
test('health identifies process availability without pretending to validate the database', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.service).toBe('ktx-carpooling');
  expect(body.status).toBe('ok');
  expect(typeof body.commit).toBe('string');
  expect(body).not.toHaveProperty('databaseReady');
});
