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
 *       隠さないと、変更前と変更後を比べたときに、変更がなくても「差分あり」になってしまう。
 *       ※ ランダムなIDは文字の幅が毎回変わり、まわりの文字の位置も動く。値だけでなく、
 *         幅の変わらない「行」や「一覧」ごと隠す（隠した四角の大きさも毎回同じにするため）。
 *         行ごと隠せないときは style で、その値の箱の幅を固定する（例：'time { display: inline-block; min-width: 12em; }'）
 */
export async function shot(page, name, caption, { mask = [], style = '' } = {}) {
  fs.mkdirSync(SHOT_DIR, { recursive: true })

  // 入力欄の中の文字が、1〜2ピクセル縦にずれて撮れることがある（入力のあと、入力欄の中の表示がわずかに
  // スクロールすることがあり、実行のタイミングで変わる）。変更がなくても「変更あり」になるので、
  // フォーカスを外して、入力欄の中のスクロールを戻し、描画が落ち着く（2フレーム）のを待ってから撮る。
  // 画面のなめらかなスクロール（割り勘の「編集」で入力欄へ動くなど）の途中で撮ると、位置が数ピクセルずれるので、
  // 画面のスクロール位置が5フレーム続けて変わらなくなるまで待つ（長くても2秒）。
  await page.evaluate(async () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    for (const input of document.querySelectorAll('input, textarea')) {
      input.scrollTop = 0
      input.scrollLeft = 0
    }
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const deadline = performance.now() + 2000
    let lastY = window.scrollY
    let still = 0
    while (still < 5 && performance.now() < deadline) {
      await nextFrame()
      still = window.scrollY === lastY ? still + 1 : 0
      lastY = window.scrollY
    }
    await nextFrame()
    await nextFrame()
  })

  await page.screenshot({
    path: path.join(SHOT_DIR, `${name}.png`),
    mask,
    maskColor: '#d0d4da',
    animations: 'disabled', // 枠の色の切り替えなど、動いている途中を撮らない（毎回同じ見た目にする）
    style, // 撮るときだけ当てる CSS（アプリのコードは変えない）。毎回変わる値の箱の大きさを固定するときに使う
  })
  fs.writeFileSync(path.join(SHOT_DIR, `${name}.txt`), caption)
}

/** 画面下のタブ（ホーム・送金・請求・履歴）。本文の中の同じ名前のリンクと区別するため */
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
  const phoneNumber = randomPhoneNumber()
  const signup = await request.post('/api/auth/signup', { data: { displayName, phoneNumber, password } })
  expect(signup.status(), '新規登録').toBe(201)
  const { userCode } = await signup.json()

  if (charge > 0) {
    const res = await request.post('/api/balance/charge', { data: { amount: charge } })
    expect(res.ok(), 'チャージ').toBeTruthy()
  }
  return { userCode, displayName, password, phoneNumber }
}

/** テスト用の電話番号（090 + ランダムな8桁）。毎回ちがう番号にして、登録済みの番号と重ならないようにする */
export function randomPhoneNumber() {
  return `090${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`
}
