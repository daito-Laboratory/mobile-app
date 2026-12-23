import { expect, test } from '@playwright/test'
import { createUser, login, randomPhoneNumber, tab } from '../helpers.js'

test('電話番号で新規登録し、ハイフン付きの電話番号でもログインできる', async ({ page }) => {
  const phone = randomPhoneNumber()
  const withHyphens = `${phone.slice(0, 3)}-${phone.slice(3, 7)}-${phone.slice(7)}`

  await page.goto('/signup')
  await page.getByLabel('表示名').fill('電話ユーザー')
  await page.getByLabel('電話番号').fill(phone)
  await page.getByLabel('パスワード', { exact: true }).fill('password123')
  await page.getByLabel('パスワード（確認）').fill('password123')
  await page.getByRole('button', { name: '登録する' }).click()
  await expect(page.getByText('登録できました')).toBeVisible()
  await page.getByRole('button', { name: 'はじめる' }).click()

  // 設定画面に、自分の電話番号が出る
  await page.getByRole('link', { name: '設定', exact: true }).click()
  await expect(page.locator('.profile-list')).toContainText(withHyphens)

  // ログアウトして、電話番号（ハイフン付き）でログインする
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'ログアウト' }).click()
  await login(page, withHyphens, 'password123')
  await expect(page.getByText('電話ユーザー さん')).toBeVisible()
})

test('同じ電話番号では、2人目は登録できない', async ({ page, request }) => {
  const taken = await createUser(request)

  await page.goto('/signup')
  await page.getByLabel('表示名').fill('2人目')
  await page.getByLabel('電話番号').fill(taken.phoneNumber)
  await page.getByLabel('パスワード', { exact: true }).fill('password123')
  await page.getByLabel('パスワード（確認）').fill('password123')
  await page.getByRole('button', { name: '登録する' }).click()
  await expect(page.getByText('この電話番号はすでに登録されています')).toBeVisible()
})

test('送金と請求の相手を、電話番号で探せる', async ({ page, request, browser, baseURL }) => {
  // 受け取る人は別のログイン状態で作る（page.request は送る人のログインに使う）
  const otherContext = await browser.newContext({ baseURL })
  const receiver = await createUser(otherContext.request, { displayName: 'E2E電話受取' })
  await otherContext.close()
  const sender = await createUser(page.request, { displayName: 'E2E電話送金', charge: 1000 })

  await login(page, sender.userCode, sender.password)
  await expect(page.getByText('E2E電話送金 さん')).toBeVisible()

  // 送金：電話番号を入れると、確認画面に相手の名前が出る
  await tab(page, '送金').click()
  await page.getByRole('tab', { name: '検索' }).click()
  await page.getByLabel('ユーザーIDまたは電話番号').fill(receiver.phoneNumber)
  await page.getByRole('button', { name: '検索', exact: true }).click()
  await page.getByRole('button', { name: 'E2E電話受取' }).click()
  await page.getByLabel('金額（円）').fill('300')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E電話受取')
  await expect(page.locator('dl.summary')).not.toContainText(receiver.phoneNumber) // 電話番号は画面に出さない

  // 請求：電話番号を入れると、確認画面に相手の名前が出る
  await tab(page, '請求').click()
  await page.getByRole('link', { name: '個人', exact: true }).click()
  await page.getByRole('link', { name: 'IDと金額を入力', exact: true }).click()
  await page.getByLabel('相手のユーザーIDまたは電話番号').fill(receiver.phoneNumber)
  await page.getByLabel('請求金額（円）').fill('200')
  await page.getByRole('button', { name: '次へ' }).click()
  await expect(page.getByText('請求先：E2E電話受取 さん')).toBeVisible()
  await page.getByRole('button', { name: '相手に請求する' }).click()
  await expect(page.getByRole('status')).toHaveText('相手に請求しました')
})

test('設定画面で電話番号を変えられる', async ({ page }) => {
  const user = await createUser(page.request)
  const next = randomPhoneNumber()

  await login(page, user.userCode, user.password)
  await page.getByRole('link', { name: '設定', exact: true }).click()
  await page.getByRole('button', { name: '電話番号を変更する' }).click()
  await page.getByLabel('電話番号').fill(next)
  await page.getByRole('button', { name: '保存する' }).click()
  await expect(page.getByText('電話番号を変更しました')).toBeVisible()

  // 新しい番号でログインできる
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'ログアウト' }).click()
  await login(page, next, user.password)
  await expect(page.getByText(`${user.displayName} さん`)).toBeVisible()
})
