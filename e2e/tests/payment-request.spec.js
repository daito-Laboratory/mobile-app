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
  const code = page.getByLabel('相手のユーザーID')
  await code.fill(payer.userCode.slice(0, 6))
  const option = page.getByRole('option').filter({ hasText: '払う人' }).filter({ hasText: payer.userCode })
  await expect(option).toBeVisible()
  await shot(page, 'payment-request-suggestions', '請求：相手のIDの候補', { mask: [code, page.getByRole('listbox')] })
  await option.click()
  await expect(code).toHaveValue(payer.userCode)
  await page.getByLabel('請求金額（円）').fill('500')
  await page.getByRole('button', { name: '次へ' }).click()
  await expect(page.getByRole('heading', { name: '相手に請求する', exact: true })).toBeVisible()
  await expect(page.getByText('払う人 さんへ')).toBeVisible()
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
  const notice = payerPage.getByRole('link', { name: '請求する人 さんから 500円 の請求' })
  await expect(notice).toBeVisible()
  const fixedTime = { mask: [payerPage.locator('time')], style: 'time { display: inline-block; min-width: 12em; }' }
  await shot(payerPage, 'payment-request-notice', '請求のお知らせ', fixedTime)
  await notice.click()
  await expect(payerPage).toHaveURL(/\/transfer$/)
  await expect(payerPage.getByRole('heading', { name: '請求一覧' })).toBeVisible()
  const focused = payerPage.locator('.person.is-focused')
  await expect(focused).toContainText('請求する人')
  await expect(focused).toBeInViewport()
  await expect(badgedTab.locator('.count-badge')).toHaveText('1')
  await shot(payerPage, 'payment-request-transfer', '送金画面の「請求一覧」', { style: '.user-label__code { visibility: hidden; }' })

  // 選ぶと金額は決まったまま確認画面へ。送金すると、残高が減り、件数が消える
  await focused.click()
  await shot(payerPage, 'payment-request-pay-confirm', '届いた請求の送金確認')
  await payerPage.getByRole('button', { name: '送金する' }).click()
  await expect(payerPage.getByRole('status')).toContainText('500円')
  await expect(payerPage.getByRole('status')).toContainText('請求する人 さんに送金しました')
  await expect(payerPage.locator('div').filter({ hasText: /^送金後の残高/ }).locator('dd')).toHaveText('500円')
  await expect(tab(payerPage, '送金')).toBeVisible() // 件数がなくなり、名前が「送金」だけに戻る
  await expect(payerPage.locator('.tab-bar .count-badge')).toHaveCount(0)

  // 払ったあとのお知らせは「支払い済み」になり、押せない
  await tab(payerPage, 'ホーム').click()
  await expect(payerPage.getByRole('link', { name: 'お知らせ', exact: true })).toBeVisible()
  await payerPage.getByRole('link', { name: 'お知らせ', exact: true }).click()
  await expect(payerPage.getByText('支払い済み')).toBeVisible()
  await expect(notice).toHaveCount(0)
  await context.close()

  // 請求した人のベルに1件出て、支払われたことがわかる（送金の受け取りと二重に出さない）
  await page.getByRole('link', { name: 'ホームへ戻る' }).click()
  await page.getByRole('link', { name: 'お知らせ（未読 1 件）' }).click()
  await expect(page.getByText('払う人 さんから請求分の 500円 を受け取りました')).toBeVisible()
  await expect(page.locator('.notification-item')).toHaveCount(1)
  await shot(page, 'payment-request-paid', '請求した人へのお知らせ（支払われた）', {
    mask: [page.locator('time')],
    style: 'time { display: inline-block; min-width: 12em; }',
  })
})

test('お知らせを開かずに請求を払っても、送金タブとベルの件数が消える', async ({ page, request }) => {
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
  await expect(page.getByRole('link', { name: 'お知らせ', exact: true })).toBeVisible()
  await expect(page.locator('.count-badge')).toHaveCount(0)
})
