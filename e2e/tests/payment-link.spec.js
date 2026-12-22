import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 毎回変わる値（隠して撮る）
const url = (page) => page.locator('.payment-link-url')
const requester = (page) => page.locator('.payment article > span')

test('請求リンクから新規登録して支払う', async ({ page, request, browser }) => {
  // 請求する人：リンクを作る
  const user = await createUser(request, { displayName: 'E2E請求' })
  await login(page, user.userCode, user.password)
  await tab(page, '請求').click()
  await page.getByRole('link', { name: 'IDが分からない人にリンクで請求' }).click()
  // 前の画面にも同じ名前の入力欄があるので、画面が切り替わるのを待つ
  await expect(page.getByRole('heading', { name: 'リンクで請求' })).toBeVisible()
  await page.getByLabel('請求金額（円）').fill('1500')
  await page.getByRole('button', { name: 'リンクを作る' }).click()
  await expect(page.getByText('請求リンクができました')).toBeVisible()
  const link = await url(page).textContent()
  expect(link).toMatch(/\/pay\/[A-Za-z0-9_-]{22}$/)

  // LINE に渡す文章に、金額とリンクが入っている
  const line = new URL(await page.getByRole('link', { name: 'LINEで送る' }).getAttribute('href'))
  expect(line.origin + line.pathname).toBe('https://line.me/R/share')
  expect(line.searchParams.get('text')).toContain('¥1,500')
  expect(line.searchParams.get('text')).toContain(link)
  await shot(page, '50-payment-link-created', '請求リンクを作った', { mask: [url(page)] })

  // 受け取った人：別のブラウザで開く。アカウントがないので新規登録する
  const context = await browser.newContext()
  const guest = await context.newPage()
  await guest.goto(link)
  await expect(guest.getByText('請求が届いています')).toBeVisible()
  await shot(guest, '51-payment-link-login', '受け取った人がリンクを開いた（ログイン前）')
  await guest.getByRole('link', { name: 'はじめての方は新規登録' }).click()
  await guest.getByLabel('表示名').fill('E2E支払')
  await guest.getByLabel('パスワード', { exact: true }).fill('password123')
  await guest.getByLabel('パスワード（確認）').fill('password123')
  await guest.getByRole('button', { name: '登録する' }).click()
  await guest.getByRole('button', { name: '請求を確認する' }).click()

  // 登録直後は残高0円なので、チャージしてから請求に戻る
  await expect(guest.getByText(`E2E請求（${user.userCode}）さんから`)).toBeVisible()
  await expect(guest.getByText('残高が足りません')).toBeVisible()
  await shot(guest, '52-payment-link-short', '新規登録のあと請求に戻る（残高不足）', { mask: [requester(guest)] })
  await guest.getByRole('link', { name: 'チャージする' }).click()
  await guest.getByLabel('金額（円）').fill('3000')
  await guest.getByRole('button', { name: 'チャージする' }).click()
  await guest.getByRole('link', { name: '請求に戻って支払う' }).click()

  await expect(guest.getByText('あなたの残高：¥3,000')).toBeVisible()
  await shot(guest, '53-payment-link-confirm', '請求の確認', { mask: [requester(guest)] })
  await guest.getByRole('button', { name: '支払う' }).click()
  await expect(guest.getByText('支払いました')).toBeVisible()
  await shot(guest, '54-payment-link-paid', '支払い完了', { mask: [requester(guest)] })

  // 開き直しても、もう支払えない
  await guest.reload()
  await expect(guest.getByText('この請求は支払い済みです')).toBeVisible()
  await expect(guest.getByRole('button', { name: '支払う' })).toHaveCount(0)
  await context.close()

  // 請求した人の残高が増えている
  await tab(page, 'ホーム').click()
  await expect(page.locator('.balance-amount')).toHaveText('¥1,500')
})

test('自分の請求リンクは支払えず、アカウントのある人はログインすると請求に戻る', async ({ page, request }) => {
  const user = await createUser(request, { displayName: 'E2E請求' })
  const res = await request.post('/api/payment-links', { data: { amount: 300, requestId: crypto.randomUUID() } })
  const { token } = await res.json()

  await page.goto(`/pay/${token}`)
  await page.getByLabel('ユーザーID').fill(user.userCode)
  await page.getByLabel('パスワード').fill(user.password)
  await page.getByRole('button', { name: 'ログイン' }).click()

  await expect(page).toHaveURL(new RegExp(`/pay/${token}$`))
  await expect(page.getByText('あなたが作った請求です（未払い）')).toBeVisible()
  await expect(page.getByRole('button', { name: '支払う' })).toHaveCount(0)
})
