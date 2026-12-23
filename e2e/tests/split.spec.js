import { expect, test } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

test('グループで割り勘を作り、支払いを入力すると精算が計算される', async ({ page, request }) => {
  // 準備：3人のグループ（最後に作った「幹事」のログイン状態で、API からグループを作る）
  const member = await createUser(request, { displayName: '参加者' })
  const friend = await createUser(request, { displayName: '友人' })
  const owner = await createUser(request, { displayName: '幹事' })
  const group = await request.post('/api/groups', { data: { name: '旅行メンバー', userCodes: [member.userCode, friend.userCode] } })
  expect(group.status(), 'グループの作成').toBe(204)

  // グループから割り勘を作る
  await login(page, owner.userCode, owner.password)
  await expect(page.getByRole('link', { name: '取引履歴を見る' })).toBeVisible()
  await page.goto('/payment/groups')
  await expect(page.getByText('旅行メンバー（3人）')).toBeVisible()
  await page.getByRole('link', { name: '割り勘', exact: true }).click()
  await expect(page.getByRole('heading', { name: '旅行メンバーの割り勘' })).toBeVisible()
  await expect(page.getByText('まだ割り勘はありません')).toBeVisible()
  await page.getByLabel('イベント名').fill('京都旅行')
  await page.getByRole('button', { name: 'イベント追加' }).click()
  await expect(page.getByRole('heading', { name: '京都旅行' })).toBeVisible()

  // 1つめ：幹事が3人の夕食 3,000円 を立て替え（初期値のまま：立て替えた人は自分、割る人は全員）
  const form = page.getByRole('form', { name: '支払いを追加' })
  await form.getByLabel('用途').fill('夕食')
  await form.getByLabel('金額（円）').fill('3000')
  await form.getByRole('button', { name: '追加する' }).click()
  await expect(page.getByText('支払い（1件）')).toBeVisible()

  // 2つめ：参加者が、幹事と自分のタクシー 1,001円 を立て替え（友人は外す。端数の1円は参加者）
  await form.getByLabel('用途').fill('タクシー')
  await form.getByLabel('金額（円）').fill('1001')
  await form.getByLabel('立て替えた人').selectOption({ label: '参加者' })
  await form.locator('.split-chip').filter({ hasText: '友人' }).click()
  await expect(form.getByText('割る人（2人）')).toBeVisible()
  await form.getByRole('button', { name: '追加する' }).click()
  await expect(page.getByText('支払い（2件）')).toBeVisible()

  // 合計 4,001円。幹事 +1,500、参加者 −500（1,001 − 1,000 − 501）、友人 −1,000
  await expect(page.locator('.split-total__amount')).toHaveText('4,001円')
  // 割る人は名前で出る（タクシーは友人を外した）
  const taxi = page.locator('.split-expenses > li').filter({ hasText: 'タクシー' })
  await expect(taxi.getByRole('list', { name: '割る人' }).getByRole('listitem')).toHaveText(['幹事', '参加者'])
  // 精算：払う額が大きい友人から
  const settlements = page.locator('.split-settlements > li')
  await expect(settlements).toHaveCount(2)
  await expect(settlements.nth(0)).toContainText('友人 → 幹事')
  await expect(settlements.nth(0)).toContainText('1,000円')
  await expect(settlements.nth(1)).toContainText('参加者 → 幹事')
  await expect(settlements.nth(1)).toContainText('500円')
  await shot(page, '60-split', '割り勘：支払いの入力')
  await page.locator('.split-settlements').scrollIntoViewIfNeeded()
  await shot(page, '61-split-result', '割り勘：支払いの一覧と精算')

  // 夕食を 6,000円 に直す → 幹事 +3,500、参加者 −1,500、友人 −2,000
  await page.locator('.split-expenses > li').filter({ hasText: '夕食' }).getByRole('button', { name: '編集' }).click()
  const edit = page.getByRole('form', { name: '支払いを編集' })
  await expect(edit.getByLabel('用途')).toHaveValue('夕食')
  await expect(edit.getByLabel('金額（円）')).toHaveValue('3000')
  await edit.getByLabel('金額（円）').fill('6000')
  await shot(page, '62-split-edit', '割り勘：支払いの編集')
  await edit.getByRole('button', { name: '保存する' }).click()
  await expect(page.getByRole('form', { name: '支払いを追加' })).toBeVisible()
  await expect(page.locator('.split-total__amount')).toHaveText('7,001円')
  await expect(settlements.nth(0)).toContainText('友人 → 幹事2,000円')
  await expect(settlements.nth(1)).toContainText('参加者 → 幹事1,500円')

  // 支払いを消すと、計算し直される
  page.on('dialog', (dialog) => dialog.accept())
  await taxi.getByRole('button', { name: '消す' }).click()
  await expect(page.getByText('支払い（1件）')).toBeVisible()
  await expect(page.locator('.split-total__amount')).toHaveText('6,000円')
  await expect(settlements).toHaveCount(2)
  await expect(settlements.nth(0)).toContainText('参加者 → 幹事2,000円')
  await expect(settlements.nth(1)).toContainText('友人 → 幹事2,000円')

  // 確定すると、精算どおりに請求が送られ、支払いは直せなくなる
  await page.getByRole('button', { name: '確定して請求する' }).click()
  await expect(page.getByText('確定済み')).toBeVisible()
  await expect(page.getByRole('form', { name: '支払いを追加' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '編集' })).toHaveCount(0)
  const requests = page.locator('.split-settlements > li')
  await expect(requests.nth(0)).toContainText('参加者 → 幹事2,000円未払い')
  await expect(requests.nth(1)).toContainText('友人 → 幹事2,000円未払い')

  // 友人が届いた請求を払うと、割り勘の画面で「支払い済み」になる
  await request.post('/api/auth/login', { data: { userCode: friend.userCode, password: friend.password } })
  expect((await request.post('/api/balance/charge', { data: { amount: 2000 } })).ok(), 'チャージ').toBeTruthy()
  const [bill] = await (await request.get('/api/payment-requests')).json()
  expect(bill.amount).toBe(2000)
  expect((await request.post(`/api/payment-requests/${bill.id}/pay`)).status(), '支払い').toBe(204)
  await page.reload()
  await expect(requests.nth(1)).toContainText('支払い済み')
  await expect(requests.nth(0)).toContainText('未払い')
  await shot(page, '63-split-confirmed', '割り勘：確定して請求を送ったあと（支払い済み・未払い）')

  // 履歴の「グループの請求」：請求した側（幹事）には、未払いのものも出る。押すと割り勘が開く
  await page.goto('/history')
  await page.getByRole('button', { name: 'グループの請求' }).click()
  const history = page.locator('.transaction-list > li')
  await expect(history).toHaveCount(2)
  await expect(history.filter({ hasText: '友人' })).toContainText('請求した')
  await expect(history.filter({ hasText: '友人' })).toContainText('旅行メンバー・京都旅行')
  await expect(history.filter({ hasText: '友人' })).toContainText('2,000円支払い済み')
  await expect(history.filter({ hasText: '参加者' })).toContainText('2,000円未払い')
  await shot(page, '64-history-groups', '履歴：グループの請求', { mask: [page.locator('.transaction-date')] })
  await history.filter({ hasText: '友人' }).getByRole('link').click()
  await expect(page.getByRole('heading', { name: '京都旅行' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'グループの請求' })).toHaveAttribute('aria-pressed', 'true')

  // 請求された側（友人）には「請求された」と出る。グループを抜けると、行は残るが割り勘は開けない
  const mine = async () => (await request.get('/api/splits/requests')).json()
  expect(await mine()).toMatchObject([{ direction: 'SENT', partnerName: '幹事', amount: 2000, paid: true, splitId: expect.any(Number) }])
  const [{ id: groupId }] = await (await request.get('/api/groups')).json()
  expect((await request.delete(`/api/groups/${groupId}/membership`)).ok(), 'グループの退会').toBeTruthy()
  expect(await mine()).toMatchObject([{ groupName: '旅行メンバー', splitId: null }])
  await history.first().getByRole('link').click()

  // 一覧に戻ると、件数・合計と「確定済み」が出る
  await page.getByRole('link', { name: '割り勘の一覧に戻る' }).click()
  await expect(page.getByRole('link', { name: /京都旅行/ })).toContainText('確定済み')
  await expect(page.getByRole('link', { name: /京都旅行/ })).toContainText('1件 ・ 6,000円')
})
