const { test, expect } = require('@playwright/test');

test('FA: ayuda contextual de la segunda pregunta', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.MAPO_URL || 'http://127.0.0.1:8000/');
  await expect(page.locator('#studySelection')).toBeVisible();
  await page.evaluate(() => {
    window.selectStudy('hospitalizacion');
    currentStep = MAPO_STUDIES.hospitalizacion.steps.findIndex(s => s.questionGroup === 'fa');
    window.renderStep();
  });
  const button = page.locator('[data-question-help="fa_dos"]');
  const help = page.locator('#qhelp_fa_dos');
  await expect(button).toBeVisible();
  await expect(help).toBeHidden();
  await button.click();
  await expect(help).toBeVisible();
  await expect(help).toHaveText('Considere las ayudas menores como rollboard, disco giratorio, cinturón ergonómico, etc. La grúa de bipedestación/elevador de banda torácica se considera equivalente al cinturón ergonómico. Debe haber al menos un kit de ayudas menores por pareja de personas trabajadoras');
  await page.screenshot({ path: 'test-results/fa-ayuda.png', fullPage: true });
  await button.click();
  await expect(help).toBeHidden();
  await page.locator('input[name="fa_dos"][value="yes"]').check();
  await expect(page.locator('input[name="fa_dos"][value="yes"]')).toBeChecked();
  expect(errors).toEqual([]);
});
