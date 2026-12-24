import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 送金画面の流れ（docs/transfer.md）：上に検索、真ん中に取引した相手の一覧、下に「請求一覧」のボタン

test('請求一覧で請求を選ぶと、金額は決まったまま確認画面に進み、払うと請求が消える', async ({ page, browser, baseURL }) => {
  // 請求する人（別のログイン状態）が、払う人に 800円を請求しておく
  const requesterContext = await browser.newContext({ baseURL })
  const payer = await createUser(page.request, { displayName: 'E2E払う人', charge: 2000 })
  await createUser(requesterContext.request, { displayName: 'E2E請求者' })
  const created = await requesterContext.request.post('/api/payment-requests', {
    data: { payerUserCode: payer.userCode, amount: 800, requestId: crypto.randomUUID() },
  })
  expect(created.ok(), '請求の作成').toBeTruthy()
  await requesterContext.close()

  await login(page, payer.userCode, payer.password)
  await expect(page.getByText('E2E払う人 さん')).toBeVisible()
  await tab(page, '送金（届いた請求 1 件）').click() // 送金タブに請求の件数が出ている

  // 下の「請求一覧」に件数が出ている。押すと届いた請求の一覧になる
  await shot(page, '59-transfer-select', '送金：送金先を選ぶ（検索・取引した相手・請求一覧）', { style: '.user-label__code { visibility: hidden; }' })
  await page.getByRole('button', { name: '請求一覧（1 件）' }).click()
  await expect(page.getByRole('heading', { name: '請求一覧' })).toBeVisible()
  await shot(page, '60-transfer-requests', '送金：請求一覧', { style: '.user-label__code { visibility: hidden; }' })
  await page.getByRole('button', { name: /E2E請求者/ }).click()

  // 金額を入れる画面は出さず、確認画面へ
  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E請求者')
  await expect(page.locator('dl.summary')).toContainText('800円')
  await expect(page.locator('dl.summary')).toContainText('届いた請求')
  await page.getByRole('button', { name: '送金する' }).click()

  await expect(page.getByRole('heading', { name: '送金完了' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('800円')
  await expect(page.getByRole('status')).toContainText('E2E請求者 さんに送金しました')
  await expect(page.getByText('1,200円', { exact: true })).toBeVisible() // 送金後の残高

  // 払った請求は、もう出てこない
  await page.getByRole('link', { name: '続けて送金する' }).click()
  await page.getByRole('button', { name: '請求一覧', exact: true }).click()
  await expect(page.getByText('届いている請求はありません')).toBeVisible()
})

test('取引した相手を選ぶと、金額を入れてから確認画面に進む', async ({ page, browser, baseURL }) => {
  const partnerContext = await browser.newContext({ baseURL })
  const partner = await createUser(partnerContext.request, { displayName: 'E2E取引相手' })
  await partnerContext.close()
  const user = await createUser(page.request, { displayName: 'E2E送る人', charge: 2000 })

  // 1回送金しておくと、取引した相手に出る
  const sent = await page.request.post('/api/transfers', {
    data: { receiverUserCode: partner.userCode, amount: 100, requestId: crypto.randomUUID() },
  })
  expect(sent.ok(), '1回目の送金').toBeTruthy()

  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E送る人 さん')).toBeVisible()
  await tab(page, '送金').click()

  const partners = page.getByRole('region', { name: '取引した相手' })
  await expect(partners.getByRole('button', { name: 'E2E取引相手' })).toBeVisible()
  await shot(page, '61-transfer-partners', '送金：取引した相手', { style: '.user-label__code { visibility: hidden; }' })
  await page.getByRole('button', { name: 'E2E取引相手' }).click()

  // 金額を入れる。「‹」で送金先の選択に戻れる
  await expect(page.getByRole('heading', { name: '金額を入力' })).toBeVisible()
  await page.getByRole('button', { name: '送金先の選択に戻る' }).click()
  await expect(page.getByRole('heading', { name: '送金', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'E2E取引相手' }).click()

  // 内容（任意）を書くと、確認画面に出る
  await page.getByLabel('金額（円）').fill('300')
  await page.getByLabel('内容（任意）').fill('昨日のランチ代')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E取引相手')
  await expect(page.locator('dl.summary')).toContainText('300円')

  await expect(page.locator('dl.summary')).toContainText('昨日のランチ代')
  await shot(page, '66-transfer-memo-confirm', '送金確認：内容のメモ')

  // 「戻って修正する」で、相手・金額・内容を保ったまま金額の画面に戻る
  await page.getByRole('button', { name: '戻って修正する' }).click()
  await expect(page.getByLabel('金額（円）')).toHaveValue('300')
  await expect(page.getByLabel('内容（任意）')).toHaveValue('昨日のランチ代')

  // 送金すると、2人の履歴と、相手のお知らせに内容が出る。書かなかった送金（1回目）には出ない
  await page.getByRole('button', { name: '確認へ' }).click()
  await page.getByRole('button', { name: '送金する' }).click()
  await expect(page.getByRole('heading', { name: '送金完了' })).toBeVisible()
  await tab(page, '履歴').click()
  const history = page.locator('.transaction-item')
  await expect(history).toHaveCount(2)
  await expect(history.nth(0)).toContainText('昨日のランチ代')
  await expect(history.nth(1).locator('.transaction-memo')).toHaveCount(0)
  await shot(page, '67-transfer-memo-history', '履歴：内容のメモ', {
    mask: [page.locator('time')],
    style: 'time { display: inline-block; min-width: 12em; }',
  })

  await login(page, partner.userCode, partner.password)
  await expect(page.getByText('E2E取引相手 さん')).toBeVisible()
  await page.goto('/notifications')
  const notices = page.locator('.notification-item')
  await expect(notices).toHaveCount(2)
  await expect(notices.nth(0)).toContainText('昨日のランチ代')
  await expect(notices.nth(1).locator('.notification-memo')).toHaveCount(0)
  await shot(page, '68-transfer-memo-notice', 'お知らせ：内容のメモ', {
    mask: [page.locator('time')],
    style: 'time { display: inline-block; min-width: 12em; }',
  })
})

test('取引した相手が増えても、一覧の枠の中だけがスクロールし、下の「請求一覧」はいつも見える', async ({ page, browser, baseURL }) => {
  const user = await createUser(page.request, { displayName: 'E2E多い人', charge: 5000 })
  // 12人に1回ずつ送金しておく（相手は別のログイン状態で作る）
  const others = await browser.newContext({ baseURL })
  for (let i = 1; i <= 12; i++) {
    const other = await createUser(others.request, { displayName: `E2E相手${i}` })
    const sent = await page.request.post('/api/transfers', {
      data: { receiverUserCode: other.userCode, amount: 10, requestId: crypto.randomUUID() },
    })
    expect(sent.ok(), `${i}人目への送金`).toBeTruthy()
  }
  await others.close()

  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E多い人 さん')).toBeVisible()
  await tab(page, '送金').click()

  const box = page.locator('.partner-box')
  await expect(box.getByRole('button')).toHaveCount(12)
  // 枠の中身が枠より高く、枠の中でスクロールできる
  expect(await box.evaluate((el) => el.scrollHeight > el.clientHeight)).toBeTruthy()
  // 画面全体はスクロールせず、上の検索と下の「請求一覧」が見えている
  await expect(page.getByLabel('ユーザーIDまたは電話番号')).toBeInViewport()
  await expect(page.getByRole('button', { name: '請求一覧', exact: true })).toBeInViewport()
  await shot(page, '62-transfer-partners-many', '送金：取引した相手が多いときは、枠の中でスクロール', { style: '.user-label__code { visibility: hidden; }' })

  // いちばん古い相手（最後）まで枠の中でスクロールして選べる
  await box.getByRole('button', { name: /E2E相手1 ?@/ }).click()
  await expect(page.getByRole('heading', { name: '金額を入力' })).toBeVisible()
})

test('検索欄に入力すると、ボタンを押さなくても相手が出る（電話番号は全部そろったときだけ）', async ({ page, browser, baseURL }) => {
  const otherContext = await browser.newContext({ baseURL })
  const other = await createUser(otherContext.request, { displayName: 'E2E検索される人' })
  await otherContext.close()
  const user = await createUser(page.request, { displayName: 'E2E探す人', charge: 1000 })

  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E探す人 さん')).toBeVisible()
  await tab(page, '送金').click()
  const input = page.getByLabel('ユーザーIDまたは電話番号')
  const results = page.getByRole('region', { name: '検索の結果' })

  // ユーザーIDは、途中まで入れると、その文字で始まる人が出る
  await input.fill(other.userCode.slice(0, 6))
  await expect(results.getByRole('button', { name: new RegExp(other.userCode) })).toBeVisible()
  await shot(page, '63-transfer-search-live', '送金：入力すると、ボタンを押さなくても候補が出る', { mask: [input, results] })

  // 電話番号は、途中までの数字では出ない。全部入れると出る
  await input.fill(other.phoneNumber.slice(0, 7))
  await expect(results).toHaveText('見つかりません')
  await input.fill(other.phoneNumber)
  await expect(results.getByRole('button', { name: /E2E検索される人/ })).toBeVisible()

  // 消すと結果も消える
  await input.fill('')
  await expect(results).toHaveCount(0)

  // 選ぶと金額の入力へ
  await input.fill(other.userCode)
  await results.getByRole('button', { name: /E2E検索される人/ }).click()
  await expect(page.getByRole('heading', { name: '金額を入力' })).toBeVisible()
})
