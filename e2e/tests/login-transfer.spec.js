import { expect, test } from '@playwright/test'
import { createUser, login, randomPhoneNumber, shot, tab } from '../helpers.js'

// ホームの残高（BalanceCard の金額）
const balance = (page) => page.locator('.balance-amount')

// 毎回変わる値（隠して撮る）。ランダムなIDは文字の幅が変わるので、値だけでなく、幅の変わらない行・一覧ごと隠す
const receiverCard = (page) => page.locator('.person.is-selected') // 金額を入れる画面の、選んだ相手

// 送金画面の「検索」で、ユーザーIDか電話番号から相手を探す
async function searchRecipient(page, query) {
  await page.getByRole('tab', { name: '検索' }).click()
  await page.getByLabel('ユーザーIDまたは電話番号').fill(query)
  await page.getByRole('button', { name: '検索', exact: true }).click()
}
const receiverRow = (page) => page.locator('dl.summary > div').filter({ hasText: '送金先' }) // 送金先の名前の行
const dateRow = (page) => page.locator('dl.summary > div').filter({ hasText: '日時' })
const partnerList = (page) => page.locator('#quick-partner') // ホームのかんたん送金の「相手」

test('ログインして送金する', async ({ page, request }) => {
  // 準備：送る人（3,000円をチャージ済み）と、受け取る人を、新しく作る（デモユーザーの残高を変えない）
  // ※ 同じ request で2人作るので、あとに作った「送る人」のログイン状態でチャージされる
  const receiver = await createUser(request, { displayName: 'E2E受取' })
  const user = await createUser(request, { displayName: 'E2Eテスト', charge: 3000 })

  // ログイン
  await page.goto('/login')
  await shot(page, '10-login', 'ログイン画面')
  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2Eテスト さん')).toBeVisible()
  await expect(balance(page)).toHaveText('3,000円')
  await shot(page, '11-home', 'ログインしたホーム（残高 3,000円）')

  // 送金：受け取る人に 500円
  await tab(page, '送金').click()
  await searchRecipient(page, receiver.userCode)
  await page.getByRole('button', { name: 'E2E受取' }).click()
  await page.getByLabel('金額（円）').fill('500')
  await shot(page, '12-transfer-input', '送金の入力（500円）', { mask: [receiverCard(page)] })
  await page.getByRole('button', { name: '確認へ' }).click()

  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E受取')
  await expect(page.locator('dl.summary')).not.toContainText(`@${receiver.userCode}`)
  await expect(page.locator('dl.summary')).toContainText('500円')
  await shot(page, '13-transfer-confirm', '送金の確認', { mask: [receiverRow(page)] })
  await page.getByRole('button', { name: '送金する' }).click()

  await expect(page.getByRole('heading', { name: '送金完了' })).toBeVisible()
  await expect(page.getByText('E2E受取 さんに 500円 を送金しました')).toBeVisible()
  await expect(page.getByText('2,500円', { exact: true })).toBeVisible() // 送金後の残高
  await shot(page, '14-transfer-complete', '送金の完了（送金後の残高 2,500円）', { mask: [receiverRow(page), dateRow(page)] })

  // ホームの残高が減っている
  await page.getByRole('link', { name: 'ホームへ戻る' }).click()
  await expect(balance(page)).toHaveText('2,500円')
  await shot(page, '15-home-after', '送金後のホーム（残高 2,500円）', { mask: [partnerList(page)] })

  // 履歴に「送った」が出る
  await tab(page, '履歴').click()
  const item = page.locator('.transaction-item').first()
  await expect(item).toContainText('送った')
  await expect(item).toContainText('E2E受取')
  await expect(item).toContainText('-500円')
  // 日時の数字は幅が時刻によって変わるので、撮るときだけ箱の幅を固定してから隠す
  await shot(page, '16-history', '履歴（-500円）', {
    mask: [page.locator('time')],
    style: 'time { display: inline-block; min-width: 12em; }',
  })
})

test('送金先のユーザーIDが存在しないと、送金できない', async ({ page, request }) => {
  const user = await createUser(request, { charge: 1000 })
  await login(page, user.userCode, user.password)
  await tab(page, '送金').click()
  await searchRecipient(page, 'nobody-here')

  await expect(page.getByText('ユーザーIDまたは電話番号が見つかりません')).toBeVisible()
  await expect(page.getByRole('heading', { name: '送金' })).toBeVisible() // 金額の画面には進まない
  await shot(page, '20-transfer-not-found', '存在しないIDへの送金はエラー')
})

test('残高が足りないと、送金できない', async ({ page, request }) => {
  const user = await createUser(request, { charge: 1000 })
  await login(page, user.userCode, user.password)
  await tab(page, '送金').click()
  await searchRecipient(page, 'alice')
  await page.getByRole('button', { name: 'Alice' }).click()
  await page.getByLabel('金額（円）').fill('5000')

  // 残高（1,000円）を超える金額は、入力した時点でエラーになり、確認へ進めない
  await expect(page.getByText('残高が不足しています')).toBeVisible()
  await expect(page.getByRole('button', { name: '確認へ' })).toBeDisabled()
  await shot(page, '21-transfer-insufficient', '残高が足りない送金は、確認へ進めない')

  // 残高は減っていない
  await tab(page, 'ホーム').click()
  await expect(balance(page)).toHaveText('1,000円')
})

test('デモユーザー alice でログインできる', async ({ page }) => {
  await login(page, 'alice', 'password123')
  await expect(page.getByText('Alice さん')).toBeVisible()
  await expect(balance(page)).toBeVisible()
})

test('パスワードが違うとログインできない', async ({ page }) => {
  await login(page, 'alice', 'wrong-password')

  await expect(page.getByText('ユーザーID（電話番号）またはパスワードが違います')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
  await shot(page, '30-login-error', 'パスワードが違うとログインできない')
})

test('ログインしていないと、画面に入れずログイン画面に戻される', async ({ page }) => {
  for (const url of ['/', '/transfer', '/history', '/settings']) {
    await page.goto(url)
    await expect(page.getByText('ユーザーIDか電話番号と、パスワードでログイン')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  }
})

test('新規登録するとユーザーIDが自動で発行され、そのIDでログインできる', async ({ page }) => {
  await page.goto('/signup')
  await page.getByLabel('表示名').fill('新規ユーザー')
  await page.getByLabel('電話番号').fill(randomPhoneNumber())
  await page.getByLabel('パスワード', { exact: true }).fill('password123')
  await page.getByLabel('パスワード（確認）').fill('password123')
  await page.getByRole('button', { name: '登録する' }).click()

  await expect(page.getByText('登録できました')).toBeVisible()
  const userCode = (await page.locator('.created-id-value').textContent()).trim()
  expect(userCode).toMatch(/^[a-z0-9]{8}$/)
  await shot(page, '40-signup-done', '新規登録：ユーザーIDが自動で発行される', { mask: [page.locator('.created-id-value')] })

  // 登録直後からログイン済み。残高は 0円
  await page.getByRole('button', { name: 'はじめる' }).click()
  await expect(page.getByText('新規ユーザー さん')).toBeVisible()
  await expect(balance(page)).toHaveText('0円')

  // ログアウトして、発行されたIDでもう一度ログインできる
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('link', { name: '設定', exact: true }).click() // ホーム右上の歯車
  await page.getByRole('button', { name: 'ログアウト' }).click()
  await expect(page.getByText('ユーザーIDか電話番号と、パスワードでログイン')).toBeVisible()
  await login(page, userCode, 'password123')
  await expect(page.getByText('新規ユーザー さん')).toBeVisible()
})
