import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 1対1の請求（docs/payment-request.md）：候補から相手を選んで請求 → 相手のベルと送金タブに件数 → お知らせから払う
test('IDの候補から請求し、相手がお知らせから開いて払う', async ({ page, browser, baseURL }) => {
  const payer = await createUser(page.request, { displayName: '払う人', charge: 1000 })
  const requester = await createUser(page.request, { displayName: '請求する人' })

  // 相手のIDを途中まで入れ、候補から選んで請求する
  await login(page, requester.userCode, requester.password)
  await tab(page, '請求').click()
  await page.getByRole('link', { name: '個人', exact: true }).click()
  await page.getByRole('link', { name: 'IDと金額を入力', exact: true }).click()
  await expect(page.getByText('まだ取引した相手がいません')).toBeVisible()
  const code = page.getByLabel('ユーザーIDまたは電話番号')
  await code.fill(payer.userCode.slice(0, 6))
  const results = page.getByRole('region', { name: '検索の結果' })
  const option = results.getByRole('button').filter({ hasText: '払う人' }).filter({ hasText: payer.userCode })
  await expect(option).toBeVisible()
  await shot(page, 'payment-request-suggestions', '請求：相手を選ぶ（検索・取引した相手）', { mask: [code, results] })
  await option.click()
  await page.getByLabel('請求金額（円）').fill('500')
  await shot(page, 'payment-request-amount', '請求：金額を入力')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByRole('heading', { name: '相手に請求する', exact: true })).toBeVisible()
  await expect(page.getByText('払う人 さんへ')).toBeVisible()
  await expect(page.getByText(/相手が承認すると/)).toHaveCount(0)
  await expect(page.getByLabel('相手に送るメモ')).toBeHidden()
  await page.getByRole('button', { name: '＋ メモを追加' }).click()
  await expect(page.getByLabel('相手に送るメモ')).toBeFocused()
  await page.getByLabel('相手に送るメモ').fill('昨日のランチ代')
  await expect(page.getByText('7/100', { exact: true })).toBeVisible()
  await shot(page, 'payment-request-confirm', '請求の確認')
  await page.getByRole('button', { name: '相手に請求する' }).click()
  await expect(page.getByRole('heading', { name: '請求完了' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('500円')
  await expect(page.getByRole('status')).toContainText('払う人 さんに請求しました')
  await shot(page, 'payment-request-sent', '請求の完了')

  // 払う人のホーム：ベルと送金タブに1件
  const context = await browser.newContext({ baseURL })
  const payerPage = await context.newPage()
  await login(payerPage, payer.userCode, payer.password)
  await expect(payerPage.getByRole('link', { name: 'お知らせ（未読 1 件）' })).toBeVisible()
  const badgedTab = tab(payerPage, '送金（届いた請求 1 件）')
  await expect(badgedTab.locator('.count-badge')).toHaveText('1')
  await shot(payerPage, 'payment-request-home', '請求が届いたホーム（ベルと送金タブに件数）')

  // お知らせを押して先を見ると、ベルの件数は消えるが、送金タブの件数は払うまで残る（下で確かめる）
  // お知らせを押すと、送金画面の「請求一覧」へ進み、その請求が目立つ
  await payerPage.getByRole('link', { name: 'お知らせ（未読 1 件）' }).click()
  const notice = payerPage.getByRole('button', { name: '請求する人 さんから 500円 の請求' })
  await expect(notice).toBeVisible()
  const fixedTime = { mask: [payerPage.locator('time')], style: 'time { display: inline-block; min-width: 12em; }' }
  await shot(payerPage, 'payment-request-notice', '請求のお知らせ', fixedTime)
  await notice.click()
  await expect(payerPage.getByRole('dialog')).toContainText('昨日のランチ代')
  await expect(payerPage.getByRole('dialog').getByText('メモ', { exact: true })).toBeVisible()
  await payerPage.getByRole('dialog').getByRole('link', { name: '請求を確認する' }).click()
  await expect(payerPage).toHaveURL(/\/transfer$/)
  await expect(payerPage.getByRole('heading', { name: '請求一覧' })).toBeVisible()
  const focused = payerPage.locator('.person.is-focused')
  await expect(focused).toContainText('請求する人')
  await expect(focused).toBeInViewport()
  await expect(badgedTab.locator('.count-badge')).toHaveText('1')
  await shot(payerPage, 'payment-request-transfer', '送金画面の「請求一覧」', { style: '.user-label__code { visibility: hidden; }' })

  // 選ぶと金額は決まったまま確認画面へ。送金すると、残高が減り、件数が消える
  await focused.click()
  await expect(payerPage.getByText('メモ：昨日のランチ代')).toBeVisible()
  await payerPage.getByRole('button', { name: '＋ メモを追加' }).click()
  await expect(payerPage.getByLabel('相手に送るメモ')).toHaveValue('')
  await payerPage.getByLabel('相手に送るメモ').fill('立て替えありがとう')
  await shot(payerPage, 'payment-request-pay-confirm', '届いた請求の送金確認')
  await payerPage.getByRole('button', { name: '送金する' }).click()
  await expect(payerPage.getByRole('status')).toContainText('500円')
  await expect(payerPage.getByRole('status')).toContainText('請求する人 さんに送金しました')
  await expect(payerPage.locator('div').filter({ hasText: /^送金後の残高/ }).locator('dd')).toHaveText('500円')
  await expect(tab(payerPage, '送金')).toBeVisible() // 件数がなくなり、名前が「送金」だけに戻る
  await expect(payerPage.locator('.tab-bar .count-badge')).toHaveCount(0)

  // 払ったあとのお知らせは「支払い済み」になり、再度支払えない
  await tab(payerPage, 'ホーム').click()
  await expect(payerPage.getByRole('link', { name: 'お知らせ', exact: true })).toBeVisible()
  await payerPage.getByRole('link', { name: 'お知らせ', exact: true }).click()
  await expect(payerPage.getByText('支払い済み')).toBeVisible()
  await notice.click()
  await expect(payerPage.getByRole('dialog')).toContainText('昨日のランチ代')
  await expect(payerPage.getByRole('dialog').getByRole('link')).toHaveCount(0)
  await context.close()

  // 請求した人のベルに1件出て、支払われたことがわかる（送金の受け取りと二重に出さない）
  await page.getByRole('link', { name: 'ホームへ戻る' }).click()
  await page.getByRole('link', { name: 'お知らせ（未読 1 件）' }).click()
  await expect(page.getByText('払う人 さんから請求分の 500円 を受け取りました')).toBeVisible()
  await expect(page.locator('.notification-item')).toHaveCount(1)
  await page.getByRole('button', { name: /請求分の/ }).click()
  await expect(page.getByRole('dialog')).toContainText('立て替えありがとう')
  await expect(page.getByRole('dialog')).not.toContainText('昨日のランチ代')
  await shot(page, 'payment-request-paid', '請求した人へのお知らせ（支払われた）', {
    mask: [page.locator('time')],
    style: 'time { display: inline-block; min-width: 12em; }',
  })
})

test('お知らせを開かずに請求を払うと送金タブの件数だけが消える', async ({ page, request }) => {
  const payer = await createUser(page.request, { charge: 1000 })
  await createUser(request, { displayName: '請求する人' })
  const created = await request.post('/api/payment-requests', {
    data: { payerUserCode: payer.userCode, amount: 300, requestId: crypto.randomUUID() },
  })
  expect(created.status(), '請求を作る').toBe(204)

  await login(page, payer.userCode, payer.password)
  await expect(page.getByRole('link', { name: 'お知らせ（未読 1 件）' })).toBeVisible()
  await expect(page.getByRole('button', { name: /請求する人/ })).toHaveCount(0) // ホームには出さない
  await tab(page, '送金（届いた請求 1 件）').click()
  await page.getByRole('button', { name: '請求一覧（1 件）' }).click()
  await page.getByRole('button', { name: /請求する人/ }).click()
  await page.getByRole('button', { name: '送金する' }).click()
  await expect(page.getByRole('status')).toContainText('300円')
  await expect(page.getByRole('status')).toContainText('請求する人 さんに送金しました')
  await tab(page, 'ホーム').click()
  await expect(tab(page, '送金').locator('.count-badge')).toHaveCount(0)
  await page.getByRole('link', { name: 'お知らせ（未読 1 件）' }).click()
  await page.getByRole('button', { name: /支払い済み/ }).click()
  await page.getByRole('button', { name: '閉じる' }).click()
  await expect(page.getByText('新着')).toHaveCount(0)
})

test('取引した相手から選んで請求でき、戻って相手と金額を直せる', async ({ page }) => {
  const first = await createUser(page.request, { displayName: '取引した人A' })
  const second = await createUser(page.request, { displayName: '取引した人B' })
  const me = await createUser(page.request, { displayName: '請求する人', charge: 1000 }) // ここから me でログイン中
  for (const { userCode } of [first, second]) {
    const sent = await page.request.post('/api/transfers', {
      data: { receiverUserCode: userCode, amount: 100, requestId: crypto.randomUUID() },
    })
    expect(sent.ok(), '送金').toBeTruthy()
  }

  await login(page, me.userCode, me.password)
  await expect(page.getByRole('link', { name: '取引履歴を見る' })).toBeVisible()
  await page.goto('/payment/individual')
  await shot(page, 'payment-request-partners', '請求：取引した相手', { style: '.user-label__code { visibility: hidden; }' })
  await page.getByRole('button', { name: '取引した人A' }).click()
  await page.getByLabel('請求金額（円）').fill('100001')
  await expect(page.getByText('1回の請求は100,000円までです')).toBeVisible()
  await expect(page.getByRole('button', { name: '確認へ' })).toBeDisabled()

  // 相手を選び直す
  await page.getByRole('button', { name: '請求する相手の選択に戻る' }).click()
  await page.getByRole('button', { name: '取引した人B' }).click()
  await page.getByLabel('請求金額（円）').fill('300')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByText('取引した人B さんへ')).toBeVisible()

  // 金額を直す。前の金額が残っている
  await page.getByRole('button', { name: '戻って修正する' }).click()
  await expect(page.getByLabel('請求金額（円）')).toHaveValue('300')
  await page.getByLabel('請求金額（円）').fill('400')
  await page.getByRole('button', { name: '確認へ' }).click()
  await page.getByRole('button', { name: '相手に請求する' }).click()
  await expect(page.getByRole('status')).toContainText('400円')
  await expect(page.getByRole('status')).toContainText('取引した人B さんに請求しました')
})

test('送った請求の一覧で、IDの請求は支払われたか、リンクはだれが払ったかがわかる', async ({ page, request }) => {
  // page.request は払う人A、request は請求する人でログインした状態になる（最後に作った人）
  const paidPayer = await createUser(page.request, { displayName: '払う人A', charge: 1000 })
  const unpaidPayer = await createUser(request, { displayName: '払う人B' })
  const requester = await createUser(request, { displayName: '請求する人' })
  for (const [payer, amount] of [[paidPayer, 500], [unpaidPayer, 300]]) {
    const created = await request.post('/api/payment-requests', {
      data: { payerUserCode: payer.userCode, amount, requestId: crypto.randomUUID() },
    })
    expect(created.status(), '請求を作る').toBe(204)
  }
  // 払う人Aだけが払う
  const [bill] = await (await page.request.get('/api/payment-requests')).json()
  expect((await page.request.post(`/api/payment-requests/${bill.id}/pay`)).status()).toBe(204)
  // 最後に請求リンクを作り、払う人Aが払う
  const link = await request.post('/api/payment-links', { data: { amount: 200 } })
  expect(link.status(), 'リンクを作る').toBe(201)
  const { id: linkId } = await link.json()
  expect((await page.request.post(`/api/payment-links/${linkId}/pay`)).status()).toBe(204)

  await login(page, requester.userCode, requester.password)
  await tab(page, '請求').click()
  await page.getByRole('link', { name: '送った請求', exact: true }).click()
  await expect(page.getByRole('heading', { name: '送った請求' })).toBeVisible()
  await expect(page).toHaveURL(/\/payment\/sent$/)

  // 新しい順：最後に作ったリンク、払う人B、払う人A
  const rows = page.locator('.sent-requests > li')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toContainText('リンクで請求')
  await expect(rows.nth(0)).toContainText('200円')
  await expect(rows.nth(0)).toContainText('1人が支払い')
  await expect(rows.nth(0)).toContainText('払う人A')
  await expect(rows.nth(1)).toContainText('払う人B')
  await expect(rows.nth(1)).toContainText('300円')
  await expect(rows.nth(1)).toContainText('未払い')
  await expect(rows.nth(2)).toContainText('払う人A')
  await expect(rows.nth(2)).toContainText('500円')
  await expect(rows.nth(2)).toContainText('支払い済み')
  await shot(page, 'payment-request-sent-list', '請求：送った請求の一覧（リンク・未払い・支払い済み）', {
    mask: [page.locator('.sent-requests time')],
    style: '.user-label__code { visibility: hidden; } .sent-requests time { display: inline-block; min-width: 11em; }',
  })

  // 見出しの「‹」で請求先の選択に戻る
  await page.getByRole('link', { name: '請求先の選択に戻る' }).click()
  await expect(page.getByRole('heading', { name: '請求先を選択' })).toBeVisible()
})
