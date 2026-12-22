import fs from 'node:fs'
import path from 'node:path'
import { expect } from '@playwright/test'

// 撮った画面の置き場所。CI がここの PNG を PR に貼る（.github/workflows/e2e.yml）
const SHOT_DIR = path.join(import.meta.dirname, 'screenshots')

/**
 * 画面を撮って保存する。
 * name：ファイル名（半角英数とハイフン。番号の順に PR に並ぶ。例：'12-transfer-input'）
 * caption：PR に出す説明（日本語でよい）
 * mask：毎回変わる値（日時・ランダムなIDなど）の場所。灰色で隠して撮る。
 *       隠さないと、変更前と変更後を比べたときに、変更がなくても「差分あり」になってしまう
 */
export async function shot(page, name, caption, { mask = [] } = {}) {
  fs.mkdirSync(SHOT_DIR, { recursive: true })
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), mask, maskColor: '#d0d4da' })
  fs.writeFileSync(path.join(SHOT_DIR, `${name}.txt`), caption)
}

/** 画面下のタブ（ホーム・送金・履歴・設定）。ホームの設定アイコンなど、同じ名前のリンクと区別するため */
export const tab = (page, name) => page.locator('.tab-bar').getByRole('link', { name, exact: true })

/** ログイン画面から、ID とパスワードでログインする（ログインの結果は呼び出し側で確かめる）。 */
export async function login(page, userCode, password) {
  await page.goto('/login')
  await page.getByLabel('ユーザーID').fill(userCode)
  await page.getByLabel('パスワード').fill(password)
  await page.getByRole('button', { name: 'ログイン' }).click()
}

/**
 * テスト用のユーザーを API で作る（毎回新しい人を作るので、何度実行しても同じ結果になる）。
 * request：Playwright の request（ブラウザとは別のログイン状態を持つ）
 * charge：作った直後にチャージする金額（0 なら残高 0 円のまま）
 */
export async function createUser(request, { displayName = 'E2Eテスト', password = 'password123', charge = 0 } = {}) {
  const signup = await request.post('/api/auth/signup', { data: { displayName, password } })
  expect(signup.status(), '新規登録').toBe(201)
  const { userCode } = await signup.json()

  if (charge > 0) {
    const res = await request.post('/api/balance/charge', { data: { amount: charge } })
    expect(res.ok(), 'チャージ').toBeTruthy()
  }
  return { userCode, displayName, password }
}
