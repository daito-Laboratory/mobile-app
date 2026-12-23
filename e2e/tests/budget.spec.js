import { expect, test } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

test('使いすぎの上限を設定すると、更新のお知らせが出て、送金の確認で注意が出る', async ({ page, request }) => {
  const receiver = await createUser(request, { displayName: 'E2E受取' })
  const user = await createUser(request, { displayName: 'E2Eテスト', charge: 3000 })
  await login(page, user.userCode, user.password)

  // 上限が未設定のホームから、使いすぎチェックへ
  const card = page.locator('.budget-card')
  await expect(card).toContainText('上限が未設定です')
  await card.click()
  await expect(page.getByRole('heading', { name: '使いすぎチェック' })).toBeVisible()

  // 長い説明は「？」を押したときだけ出る
  const help = page.getByRole('button', { name: '使用金額の説明' })
  const helpText = page.getByText('チャージと受け取った金額は含みません。')
  await expect(helpText).toBeHidden()
  await help.click()
  await expect(helpText).toBeVisible()
  await shot(page, '50-budget-help', '使いすぎチェック：「？」の説明')
  await page.getByRole('button', { name: '閉じる' }).click()
  await expect(helpText).toBeHidden()

  // 上限を設定すると、お知らせが出て、自動で消える
  await page.getByLabel('上限（1ヶ月）').fill('1000')
  await page.getByRole('button', { name: '設定する' }).click()
  const toast = page.getByText('上限を更新しました')
  await expect(toast).toBeVisible()
  await expect(page.getByText('あと1,000円', { exact: true })).toBeVisible()
  await shot(page, '51-budget-updated', '使いすぎチェック：上限を更新')
  await expect(toast).toBeHidden()

  // 上限を超える送金は、確認画面で知らせる（送金はできる）
  await page.goto('/transfer')
  await page.getByLabel('送金先のユーザーID').fill(receiver.userCode)
  await page.getByLabel('金額（円）').fill('1500')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByText('この送金で上限を500円超えます')).toBeVisible()
  await page.getByRole('button', { name: '送金する' }).click()
  await expect(page.getByRole('heading', { name: '送金完了' })).toBeVisible()

  // ホームの使用金額に入る
  await page.goto('/')
  await expect(card).toContainText('1,500円 / 1,000円')
  await expect(card).toContainText('上限を500円超えています')
  await shot(page, '52-home-budget-over', 'ホーム：上限を超えたとき', { mask: [page.locator('ul.partner-list')] })
})
