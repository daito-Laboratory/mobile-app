import { expect, test } from '@playwright/test'
import { createUser, login, randomPhoneNumber, shot } from '../helpers.js'

// パスワードの再設定（docs/user-settings.md の「パスワードの再設定」）：電話番号にお試し SMS が届き、そのリンクから新しいパスワードを決める

const SENT = '登録されている電話番号なら、再設定のリンクを SMS で送りました。30分以内にリンクを開いてください'
const TOKEN_INVALID = 'このリンクは使えません。期限が切れたか、すでに使われています。もう一度やり直してください'

test('パスワードを忘れたら、SMS のリンクから再設定して、新しいパスワードでログインできる（リンクは1回だけ）', async ({ page }) => {
  const user = await createUser(page.request, { displayName: 'E2E再設定', password: 'oldpassword1' })
  await page.request.post('/api/auth/logout') // ログインしていない人として始める

  // ログイン画面から「パスワードを忘れた方」へ
  await page.goto('/login')
  await page.getByRole('link', { name: 'パスワードを忘れた方' }).click()
  await expect(page.getByRole('heading', { name: 'パスワードの再設定' })).toBeVisible()
  await page.getByLabel('登録した電話番号').fill(user.phoneNumber)
  await page.getByRole('button', { name: 'SMS を送る' }).click()
  await expect(page.getByRole('status')).toHaveText(SENT)
  await shot(page, '41-password-forgot-sent', 'パスワードの再設定：SMS を送った')

  // お試し SMS に届いたリンクを開く
  await page.getByRole('link', { name: 'お試し SMS を開く' }).click()
  const sms = page.getByRole('list', { name: '届いた SMS' }).getByRole('listitem')
  await expect(sms).toHaveCount(1)
  await expect(sms).toContainText(`${user.phoneNumber.slice(-4)} 宛て`)
  await expect(sms).toContainText('/password/reset?token=')
  // 毎回変わる「宛先の下4桁・日時」と「リンク（合言葉）」は隠す。リンクの行は折り返しが変わるので高さを固定する
  await shot(page, '42-demo-sms', 'お試し SMS：再設定のリンクが届いた', {
    mask: [page.locator('.demo-sms-meta'), page.locator('.demo-sms-url')],
    style: '.demo-sms-url { display: block; height: 4.5em; overflow: hidden; }',
  })
  await sms.getByRole('link', { name: 'リンクを開く' }).click()
  await expect(page).toHaveURL(/\/password\/reset\?token=/)
  const resetUrl = page.url()

  // 新しいパスワードを決める
  await page.getByLabel('新しいパスワード', { exact: true }).fill('newpassword1')
  await page.getByLabel('新しいパスワード（確認）', { exact: true }).fill('newpassword1')
  await shot(page, '43-password-reset', 'パスワードの再設定：新しいパスワードを入れる')
  await page.getByRole('button', { name: 'パスワードを再設定する' }).click()

  // ログイン画面に戻り、新しいパスワードでログインできる（前のパスワードは使えない）
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('status')).toHaveText('パスワードを再設定しました。新しいパスワードでログインしてください')
  const old = await page.request.post('/api/auth/login', { data: { userCode: user.userCode, password: 'oldpassword1' } })
  expect(old.status()).toBe(401)
  await login(page, user.phoneNumber, 'newpassword1')
  await expect(page.getByText('E2E再設定 さん')).toBeVisible()

  // 同じリンクは、もう使えない
  await page.goto(resetUrl)
  await page.getByLabel('新しいパスワード', { exact: true }).fill('another12345')
  await page.getByLabel('新しいパスワード（確認）', { exact: true }).fill('another12345')
  await page.getByRole('button', { name: 'パスワードを再設定する' }).click()
  await expect(page.getByRole('alert')).toHaveText(TOKEN_INVALID)
  await expect(page.getByRole('link', { name: 'SMS をもう一度送る' })).toBeVisible()
})

test('登録されていない電話番号でも同じ「送りました」が出て、SMS は届かない', async ({ page }) => {
  await page.goto('/password/forgot')
  await page.getByLabel('登録した電話番号').fill(randomPhoneNumber())
  await page.getByRole('button', { name: 'SMS を送る' }).click()
  await expect(page.getByRole('status')).toHaveText(SENT)

  await page.getByRole('link', { name: 'お試し SMS を開く' }).click()
  await expect(page.getByText('SMS はまだ届いていません')).toBeVisible()
})

test('電話番号の形が違うときは、送る前にエラーを出す', async ({ page }) => {
  await page.goto('/password/forgot')
  await page.getByLabel('登録した電話番号').fill('12345')
  await page.getByRole('button', { name: 'SMS を送る' }).click()
  await expect(page.getByText('電話番号は0から始まる10桁か11桁で入力してください')).toBeVisible()
})
