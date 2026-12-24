import { expect, test } from '@playwright/test'
import { createUser, login, randomPhoneNumber, shot, tab } from '../helpers.js'

// 請求リンク（docs/payment-link.md）：リンク（/pay/<番号>）を作る → アカウントのない人が開く → 新規登録 → そのまま払う
test('請求リンクを、アカウントのない人が登録してから払う', async ({ page, browser, baseURL }) => {
  // 請求する人がリンクを作る
  const requester = await createUser(page.request, { displayName: 'E2E幹事' })
  await login(page, requester.userCode, requester.password)
  await expect(page.getByText('E2E幹事 さん')).toBeVisible()
  await tab(page, '請求').click()
  await page.getByRole('link', { name: '個人', exact: true }).click()
  await page.getByRole('link', { name: 'リンクで請求', exact: true }).click()
  await page.getByRole('link', { name: '請求方法の選択に戻る' }).click()
  await page.getByRole('link', { name: 'リンクで請求', exact: true }).click()
  await expect(page.getByText('1円〜100,000円', { exact: true })).toBeVisible()
  await expect(page.getByLabel('相手のユーザーID')).toHaveCount(0)
  await expect(tab(page, '請求')).toHaveAttribute('aria-current', 'page')
  await shot(page, 'payment-link-create', 'リンクで請求')
  const amount = page.getByLabel('1人あたりの金額（円）')
  await amount.fill('700')
  const help = page.getByRole('button', { name: '請求リンクの説明' })
  const dialog = page.getByRole('dialog', { name: '請求リンクについて' })
  await expect(dialog).toBeHidden()
  await help.click()
  await expect(dialog).toContainText('相手のIDがわからなくても')
  await shot(page, 'payment-link-help', 'リンク請求のヘルプ')
  await dialog.getByRole('button', { name: '閉じる' }).click()
  await expect(dialog).toBeHidden()
  await help.click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await help.click()
  await page.mouse.click(5, 5)
  await expect(dialog).toBeHidden()
  await expect(amount).toHaveValue('700')
  await page.getByRole('button', { name: '＋ メモを追加' }).click()
  await page.getByLabel('相手に送るメモ').fill('会場費')
  await page.getByRole('button', { name: 'リンクを作る' }).click()
  await expect(page.getByText('請求リンクができました')).toBeVisible()
  const url = await page.getByLabel('請求リンクのURL').inputValue()
  expect(url).toMatch(/\/pay\/\d+$/) // 金額などは URL に入らず、番号だけ

  // 別のブラウザ（ログインしていない人）でリンクを開くと、新規登録の画面になる
  const guestContext = await browser.newContext({ baseURL })
  const guest = await guestContext.newPage()
  await guest.goto(url)
  await expect(guest).toHaveURL(/\/signup$/)
  await expect(guest.getByText('請求が届いています。登録が済むと、請求の画面に進めます')).toBeVisible()

  await guest.getByLabel('表示名').fill('E2E参加者')
  await guest.getByLabel('電話番号').fill(randomPhoneNumber())
  await guest.getByLabel('パスワード', { exact: true }).fill('password123')
  await guest.getByLabel('パスワード（確認）').fill('password123')
  await guest.getByRole('button', { name: '登録する' }).click()
  await guest.getByRole('button', { name: '請求の画面へ進む' }).click()

  // 登録のあとは、請求の画面に戻ってくる。だれに・いくらかは DB から読む
  await expect(guest).toHaveURL(url)
  await expect(guest.getByText('E2E幹事 さんから')).toBeVisible()
  await expect(guest.getByText('メモ：会場費')).toBeVisible()
  await expect(guest.getByText('700円', { exact: true })).toBeVisible()

  // 登録したばかりで残高が0円なので払えず、この画面のままチャージできる（金額は不足分が入っている）
  await guest.getByRole('button', { name: '承認して送金' }).click()
  await expect(guest.getByRole('alert')).toHaveText('残高が不足しています')
  await expect(guest.getByText('（あと700円足りません）')).toBeVisible()
  const chargeAmount = guest.getByLabel('チャージする金額（円）')
  await expect(chargeAmount).toHaveValue('700')
  await shot(guest, 'payment-link-charge', '請求リンク：残高が足りないときのチャージ')
  await chargeAmount.fill('1000')
  await guest.getByRole('button', { name: 'チャージする' }).click()
  await expect(guest.getByRole('status')).toHaveText('1,000円チャージしました（残高：1,000円）')
  await expect(guest.getByRole('alert')).toHaveCount(0)

  // チャージしたら、そのままメモを添えて払える
  await guest.getByRole('button', { name: '＋ メモを追加' }).click()
  await guest.getByLabel('相手に送るメモ').fill('予約ありがとう')
  await guest.getByRole('button', { name: '承認して送金' }).click()
  await expect(guest.getByRole('status')).toContainText('E2E幹事 さんに送金しました')
  await shot(guest, 'payment-link-done', '請求リンクの支払いの完了')

  // もう一度開くと支払い済みで、2回は払えない
  await guest.reload()
  await expect(guest.getByText('この請求は支払い済みです')).toBeVisible()
  await expect(guest.getByText('メモ：会場費')).toBeVisible()
  await expect(guest.getByText('予約ありがとう')).toHaveCount(0)
  await expect(guest.getByRole('button', { name: '承認して送金' })).toHaveCount(0)
  await guestContext.close()

  // 請求した人の残高が増えている
  await tab(page, 'ホーム').click()
  await expect(page.locator('.balance-amount')).toHaveText('700円')
  await tab(page, '履歴').click()
  await expect(page.locator('.transaction-memo')).toHaveText('メモ：予約ありがとう')
})

test('請求リンクを、アカウントを持っている人がログインしてから払う', async ({ page, browser, baseURL }) => {
  const requester = await createUser(page.request, { displayName: 'E2E幹事' })
  const created = await page.request.post('/api/payment-links', { data: { amount: 300 } })
  expect(created.status(), '請求リンクを作る').toBe(201)
  const { id } = await created.json()

  // 払う人は、先にアカウントを持っている（別のブラウザで作り、チャージしておく）
  const payerContext = await browser.newContext({ baseURL })
  const payer = await createUser(payerContext.request, { displayName: 'E2E会員', charge: 1000 })
  await payerContext.clearCookies()
  const payerPage = await payerContext.newPage()

  // 新規登録の画面から「ログイン」を選び、ログインすると請求の画面に戻ってくる
  await payerPage.goto(`/pay/${id}`)
  await expect(payerPage).toHaveURL(/\/signup$/)
  await payerPage.getByRole('link', { name: 'ログイン' }).click()
  await expect(payerPage.getByText('ログインすると、届いた請求の画面に進みます')).toBeVisible()
  await payerPage.getByLabel('ユーザーID').fill(payer.userCode)
  await payerPage.getByLabel('パスワード').fill(payer.password)
  await payerPage.getByRole('button', { name: 'ログイン' }).click()

  await expect(payerPage).toHaveURL(new RegExp(`/pay/${id}$`))
  await expect(payerPage.getByText('E2E幹事 さんから')).toBeVisible()
  await payerPage.getByRole('button', { name: '承認して送金' }).click()
  await expect(payerPage.getByRole('status')).toContainText('E2E幹事 さんに送金しました')
  await payerContext.close()
})

test('ない番号の請求リンクは、払えない', async ({ page }) => {
  const user = await createUser(page.request, { displayName: 'E2E参加者' })
  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E参加者 さん')).toBeVisible()

  await page.goto('/pay/abc')
  await expect(page.getByRole('alert')).toHaveText('請求リンクが見つかりません')
  await expect(page.getByRole('button', { name: '承認して送金' })).toHaveCount(0)
})
