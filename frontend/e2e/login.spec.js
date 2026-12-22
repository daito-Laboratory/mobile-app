import { expect, test } from '@playwright/test'
import { snap } from './helpers.js'

// 画面の自動テストの見本（ログイン → ホーム）。
// 自分の画面のテストは、このファイルをコピーして e2e/<機能>.spec.js を作る（書き方は README.md の「画面の自動テスト」）。
// 「操作する → 出るはずの文字を expect で待つ → snap でスクショを残す」を、画面が変わるたびに繰り返す。
test('ログインすると、ホームが出る', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL('/login') // ログインしていなければ、ログイン画面になる
  await expect(page.getByRole('button', { name: 'ログイン' })).toBeVisible()
  await snap(page, 'login-01', 'ログイン')

  await page.getByLabel('ユーザーID').fill('alice')
  await page.getByLabel('パスワード').fill('password123')
  await snap(page, 'login-02-filled', 'ログイン（入力後）')

  await page.getByRole('button', { name: 'ログイン' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByText('かんたん送金')).toBeVisible()
  await expect(page.locator('.balance-amount')).toHaveText(/^¥[\d,]+$/) // 残高は変わるので、金額は決め打ちしない
  await snap(page, 'login-03-home', 'ホーム')
})
