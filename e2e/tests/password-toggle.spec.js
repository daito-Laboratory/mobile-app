import { expect, test } from '@playwright/test'
import { shot } from '../helpers.js'

test('パスワードは隠れていて、目のボタンで表示と非表示を切り替えられる', async ({ page }) => {
  await page.goto('/login')
  const input = page.getByLabel('パスワード', { exact: true })
  await input.fill('password123')
  await expect(input).toHaveAttribute('type', 'password')

  await page.getByRole('button', { name: '入力した文字を表示' }).click()
  await expect(input).toHaveAttribute('type', 'text')
  await shot(page, '31-password-visible', 'パスワードを表示したログイン画面')

  await page.getByRole('button', { name: '入力した文字を隠す' }).click()
  await expect(input).toHaveAttribute('type', 'password')
  await expect(input).toHaveValue('password123')
})
