import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 相手を選ぶ一覧（docs/contacts.md）：ユーザーIDを入力せずに、送金・請求・グループへの招待をする

// 一覧の中の人（押して選ぶボタン）。並ぶ人のIDは毎回変わるので、撮るときは隠す
const contact = (page, name) => page.locator('.contact').filter({ hasText: name })
const codes = (page) => page.locator('.contact__code')

test('取引した相手と同じグループの人を、IDを入力せずに選べる', async ({ page, request, playwright, baseURL }) => {
  // 準備：取引した相手、同じグループの人、まったく関係のない人
  const partner = await createUser(request, { displayName: '取引相手' })
  const mate = await createUser(request, { displayName: 'グループ仲間' })
  await createUser(request, { displayName: '無関係な人' })
  const user = await createUser(request, { displayName: 'E2E選ぶ人', charge: 3000 })
  const sent = await request.post('/api/transfers', {
    data: { receiverUserCode: partner.userCode, amount: 100, requestId: crypto.randomUUID() },
  })
  expect(sent.ok(), '送金').toBeTruthy()
  const grouped = await request.post('/api/groups', { data: { name: '旅行', userCodes: [mate.userCode] } })
  expect(grouped.status(), 'グループ作成').toBe(204)

  // API は、取引した相手 → 同じグループの人の順に、その2人だけを返す
  expect(await (await request.get('/api/contacts')).json()).toEqual([
    { userCode: partner.userCode, displayName: '取引相手' },
    { userCode: mate.userCode, displayName: 'グループ仲間' },
  ])
  // 相手の側からは、自分だけが見える（相手の相手までは見えない）
  const mateApi = await playwright.request.newContext({ baseURL })
  await mateApi.post('/api/auth/login', { data: { userCode: mate.userCode, password: mate.password } })
  expect(await (await mateApi.get('/api/contacts')).json()).toEqual([
    { userCode: user.userCode, displayName: 'E2E選ぶ人' },
  ])
  await mateApi.dispose()

  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E選ぶ人 さん')).toBeVisible()

  // 送金：押して選ぶ。もう一度押すと外れる
  await tab(page, '送金').click()
  await expect(page.locator('.contact')).toHaveCount(2)
  await contact(page, '取引相手').click()
  await expect(contact(page, '取引相手')).toHaveAttribute('aria-pressed', 'true')
  await contact(page, '取引相手').click()
  await expect(page.getByLabel('送金先のユーザーID')).toHaveValue('')
  await contact(page, 'グループ仲間').click()
  await page.getByLabel('金額（円）').fill('500')
  await shot(page, '50-contacts-transfer', '送金の相手を一覧から選ぶ', {
    mask: [codes(page), page.getByLabel('送金先のユーザーID')],
  })
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.locator('dl.summary')).toContainText('グループ仲間')

  // 請求：確認の画面に名前も出る
  await tab(page, '請求').click()
  await page.getByRole('link', { name: '個人', exact: true }).click()
  await contact(page, '取引相手').click()
  await page.getByLabel('請求金額（円）').fill('800')
  await shot(page, '51-contacts-payment', '請求の相手を一覧から選ぶ', {
    mask: [codes(page), page.getByLabel('相手のユーザーID')],
  })
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByText(`請求先：取引相手（@${partner.userCode}）さん`)).toBeVisible()
  await page.getByRole('button', { name: '相手に請求する' }).click()
  await expect(page.getByRole('status')).toHaveText('相手に請求しました')

  // グループ：何人でも選んで作れる
  await page.goto('/payment/groups')
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'グループを作成する' }).click()
  await page.getByLabel('グループ名').fill('食事会')
  await contact(page, '取引相手').click()
  await contact(page, 'グループ仲間').click()
  await shot(page, '52-contacts-group', 'グループに招待する人を一覧から選ぶ', { mask: [codes(page)] })
  await page.getByRole('button', { name: 'グループを作成する', exact: true }).click()
  await expect(page.getByText('食事会（3人）')).toBeVisible()

  // 参加中のグループへの追加：まだ参加していない人だけが並ぶ
  await page.getByText('旅行（2人）').click()
  const travel = page.locator('.group-card').filter({ hasText: '旅行（2人）' })
  await expect(travel.locator('.contact')).toHaveCount(1)
  await travel.locator('.contact').filter({ hasText: '取引相手' }).click()
  await travel.getByRole('button', { name: 'メンバーを追加する' }).click()
  await expect(page.getByText('旅行（3人）')).toBeVisible()
})
