import { expect, test } from '@playwright/test'
import { createUser } from '../helpers.js'

test('送金と請求の支払いで通算2回になった相手を選び、金額を選択・入力できる', async ({ page, request }) => {
  const sender = await createUser(request, { displayName: '送る人', charge: 5000 })
  const payer = await createUser(page.request, { charge: 5000 })
  await expect(await request.post('/api/transfers', {
    data: { receiverUserCode: payer.userCode, amount: 500, requestId: crypto.randomUUID() },
  })).toBeOK()
  await expect(await request.post('/api/payment-requests', {
    data: { payerUserCode: payer.userCode, amount: 300, requestId: crypto.randomUUID() },
  })).toBeOK()

  await page.goto('/')
  const partner = page.getByRole('button', { name: /よくやり取りする相手/ })
  await expect(partner).toContainText('該当者なし')
  await expect(partner).toBeDisabled()
  const [bill] = await (await page.request.get('/api/payment-requests')).json()
  await expect(await page.request.post(`/api/payment-requests/${bill.id}/pay`)).toBeOK()
  await page.reload()
  await partner.click()
  await page.getByRole('option').filter({ hasText: sender.userCode }).click()

  const amount = page.getByRole('combobox', { name: /金額/ })
  await amount.click()
  await page.getByRole('option', { name: '2,000円', exact: true }).click()
  await expect(amount).toHaveValue('2000')
  await amount.press('ArrowUp')
  await amount.press('Enter')
  await expect(amount).toHaveValue('10000')
  const send = page.locator('.quick-send').getByRole('button', { name: '送金する' })
  for (const value of ['0', '1.5', '100001']) {
    await amount.fill(value)
    await send.click()
    await expect(page.locator('.quick-send__error')).toContainText('整数')
  }
  await amount.fill('1234')
  await send.click()
  await expect(page).toHaveURL(/\/transfer\/confirm$/)
  await expect(page.getByText('1,234円', { exact: true })).toBeVisible()
})
