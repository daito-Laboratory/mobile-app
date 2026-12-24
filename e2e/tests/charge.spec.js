import { expect, test } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

test('チャージすると、完了の表示と新しい残高が出る', async ({ page, request }) => {
  const user = await createUser(request)
  await login(page, user.userCode, user.password)
  await expect(page.locator('.balance-amount')).toHaveText('0円')

  // 画面を開いたときの残高（0円）が、チャージのあとに遅れて届いても、新しい残高のままになる
  let release
  const charged = new Promise((resolve) => { release = resolve })
  await page.route('**/api/balance', async (route) => {
    const response = await route.fetch()
    await charged
    await route.fulfill({ response })
  })
  await page.getByRole('link', { name: 'チャージ' }).click()
  await page.getByRole('button', { name: '3,000円' }).click()
  await page.getByRole('button', { name: 'チャージする' }).click()

  await expect(page.getByRole('status')).toContainText('3,000円')
  await expect(page.getByRole('status')).toContainText('チャージしました')
  const late = page.waitForResponse('**/api/balance')
  release()
  await (await late).finished()
  await page.waitForTimeout(200) // 届いた残高が画面に反映されるのを待つ
  await expect(page.locator('dl.summary')).toContainText('現在の残高3,000円')
  await shot(page, 'charge-complete', 'チャージの完了')
})

test('残高画面に、チャージ履歴（金額・日時・チャージ後の残高）が新しい順に出る', async ({ page, request }) => {
  await createUser(request, { displayName: 'ほかの人', charge: 500 }) // ほかの人のチャージは出ない
  const user = await createUser(request)
  await login(page, user.userCode, user.password)
  await page.getByRole('link', { name: '詳細' }).click()
  await expect(page.getByText('チャージ履歴はありません')).toBeVisible()

  for (const amount of [3000, 1000]) {
    expect((await page.request.post('/api/balance/charge', { data: { amount } })).ok(), 'チャージ').toBeTruthy()
  }
  // 上限を超えてチャージできなかったものは残らない
  expect((await page.request.post('/api/balance/charge', { data: { amount: 100001 } })).status()).toBe(400)
  await page.getByRole('button', { name: '更新' }).click()
  const charges = page.locator('.charge-history > li')
  await expect(charges).toHaveCount(2)
  await expect(charges.nth(0)).toContainText('+1,000円チャージ後の残高 4,000円')
  await expect(charges.nth(1)).toContainText('+3,000円チャージ後の残高 3,000円')
  await expect(charges.nth(0).locator('time')).toHaveText(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/)
  await shot(page, 'charge-history', '残高：チャージ履歴', {
    mask: [page.locator('.charge-history time'), page.locator('.balance-meta span')],
  })
})
