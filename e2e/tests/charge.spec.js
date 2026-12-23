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
