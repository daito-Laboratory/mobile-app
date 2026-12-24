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
  // 払われたあとは、イベントを削除できない
  await expect(page.getByRole('button', { name: 'イベントを削除' })).toHaveCount(0)
  expect((await request.delete(new URL(page.url()).pathname.replace('/payment/', '/api/'))).status(), '払われたイベントの削除').toBe(409)
  await shot(page, '63-split-confirmed', '割り勘：確定して請求を送ったあと（支払い済み・未払い）')

  // 履歴：割り勘で動いたお金には、イベント名が出る。関係のない送金には出ない。まだ払われていない請求（参加者の分）は並ばない
  expect((await request.post('/api/balance/charge', { data: { amount: 100 } })).ok(), 'チャージ').toBeTruthy()
  const transfer = await request.post('/api/transfers', { data: { receiverUserCode: owner.userCode, amount: 100, requestId: crypto.randomUUID() } })
  expect(transfer.ok(), '割り勘と関係のない送金').toBeTruthy()
  await page.goto('/history')
  const history = page.locator('.transaction-item')
  await expect(history).toHaveCount(2)
  await expect(history.nth(0)).toContainText('受け取り友人')
  await expect(history.nth(0)).toContainText('+100円')
  await expect(history.nth(0)).not.toContainText('京都旅行')
  await expect(history.nth(1)).toContainText('受け取り友人京都旅行')
  await expect(history.nth(1)).toContainText('+2,000円')
  await shot(page, '64-history-split', '履歴：割り勘のイベント名', { mask: [page.locator('.transaction-date')] })
  // 払った側（友人）の履歴にも、イベント名が出る
  expect(await (await request.get('/api/transfers')).json()).toMatchObject([
    { direction: 'SENT', amount: 100, eventName: null },
    { direction: 'SENT', amount: 2000, eventName: '京都旅行' },
  ])
  await page.goBack()

  // 一覧に戻ると、件数・合計と「確定済み」が出る
  await page.getByRole('link', { name: '割り勘の一覧に戻る' }).click()
  await expect(page.getByRole('link', { name: /京都旅行/ })).toContainText('確定済み')
  await expect(page.getByRole('link', { name: /京都旅行/ })).toContainText('1件 ・ 6,000円')

  // 確定して送った請求は、請求の「送った請求」にも、イベント名のラベル付きで出る（履歴と同じ形）
  await page.goto('/payment/sent')
  const sent = page.locator('.sent-requests > li')
  await expect(sent).toHaveCount(2)
  await expect(sent.filter({ hasText: '友人' })).toContainText('支払い済み')
  await expect(sent.filter({ hasText: '参加者' })).toContainText('未払い')
  await expect(sent.locator('.transaction-event', { hasText: '京都旅行' })).toHaveCount(2)
})

test('イベントを削除すると一覧から消え、未払いの請求も取り消される', async ({ page, request }) => {
  const friend = await createUser(request, { displayName: '友人' })
  const owner = await createUser(request, { displayName: '幹事' })
  const group = await request.post('/api/groups', { data: { name: '旅行メンバー', userCodes: [friend.userCode] } })
  expect(group.status(), 'グループの作成').toBe(204)
  const [{ id: groupId }] = await (await request.get('/api/groups')).json()
  const createSplit = async (title) => {
    const { id } = await (await request.post(`/api/groups/${groupId}/splits`, { data: { title } })).json()
    const expense = { purpose: '夕食', amount: 3000, payerUserCode: owner.userCode, participantUserCodes: [owner.userCode, friend.userCode] }
    expect((await request.post(`/api/splits/${id}/expenses`, { data: expense })).status(), '支払いの追加').toBe(204)
    return id
  }
  const open = await createSplit('入力中の旅行')
  const confirmed = await createSplit('確定した旅行')
  expect((await request.post(`/api/splits/${confirmed}/confirm`)).status(), '確定').toBe(204)

  // 友人に請求とお知らせが届いている
  await request.post('/api/auth/login', { data: { userCode: friend.userCode, password: friend.password } })
  const bills = async () => (await request.get('/api/payment-requests')).json()
  const notices = async () => (await (await request.get('/api/notifications')).json()).filter((n) => n.type === 'PAYMENT_REQUESTED')
  expect(await bills()).toHaveLength(1)
  expect(await notices()).toHaveLength(1)

  await login(page, owner.userCode, owner.password)
  await expect(page.getByRole('link', { name: '取引履歴を見る' })).toBeVisible()

  // 確定する前：確認で「キャンセル」なら消えない
  await page.goto(`/payment/splits/${open}`)
  const remove = page.getByRole('button', { name: 'イベントを削除' })
  page.once('dialog', (dialog) => dialog.dismiss())
  await remove.click()
  await expect(page.getByRole('heading', { name: '入力中の旅行' })).toBeVisible()
  await remove.scrollIntoViewIfNeeded()
  await shot(page, '65-split-delete', '割り勘：イベントを削除')

  // 「OK」なら一覧に戻り、イベントが消えている
  page.once('dialog', (dialog) => dialog.accept())
  await remove.click()
  await expect(page.getByRole('heading', { name: '旅行メンバーの割り勘' })).toBeVisible()
  await expect(page.getByRole('link', { name: /確定した旅行/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /入力中の旅行/ })).toHaveCount(0)
  expect(await bills(), 'ほかのイベントの請求は残る').toHaveLength(1)

  // 確定したあと：請求も取り消されることを確認に出し、友人の請求とお知らせも消える
  await page.getByRole('link', { name: /確定した旅行/ }).click()
  let message = ''
  page.once('dialog', (dialog) => {
    message = dialog.message()
    return dialog.accept()
  })
  await remove.click()
  await expect(page.getByText('まだ割り勘はありません')).toBeVisible()
  expect(message).toContain('送った請求も取り消されます')
  expect(await bills()).toHaveLength(0)
  expect(await notices()).toHaveLength(0)
})
