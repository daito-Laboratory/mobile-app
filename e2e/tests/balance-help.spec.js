import { expect, test } from '@playwright/test'
import { createUser, login } from '../helpers.js'

test('残高画面の「？」を押すと説明が出て、閉じられる', async ({ page, request }) => {
  const user = await createUser(request)
  await login(page, user.userCode, user.password)
  await page.getByRole('link', { name: '詳細 ›' }).click()

  const text = page.getByText('この残高はアプリ内の仮想残高です。')
  await expect(text).toBeHidden()
  await page.getByRole('button', { name: '残高の説明' }).click()
  await expect(text).toBeVisible()
  await page.getByRole('button', { name: '閉じる' }).click()
  await expect(text).toBeHidden()
})
