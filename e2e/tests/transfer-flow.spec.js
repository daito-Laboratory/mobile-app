import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 送金画面の流れ（docs/transfer.md）：送金先を「請求が来てる人・友達・検索」から選ぶ

test('請求が来てる人を選ぶと、金額は決まったまま確認画面に進み、払うと請求が消える', async ({ page, browser, baseURL }) => {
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

  // 請求が届いているので、はじめは「請求が来てる人」が選ばれている
  await expect(page.getByRole('tab', { name: /請求が来てる人/ })).toHaveAttribute('aria-selected', 'true')
  await shot(page, '60-transfer-requests', '送金：請求が来てる人')
  await page.getByRole('button', { name: /E2E請求者/ }).click()

  // 金額を入れる画面は出さず、確認画面へ
  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E請求者')
  await expect(page.locator('dl.summary')).toContainText('800円')
  await expect(page.locator('dl.summary')).toContainText('届いた請求')
  await page.getByRole('button', { name: '送金する' }).click()

  await expect(page.getByRole('heading', { name: '送金完了' })).toBeVisible()
  await expect(page.getByText('E2E請求者 さんに 800円 を送金しました')).toBeVisible()
  await expect(page.getByText('1,200円', { exact: true })).toBeVisible() // 送金後の残高

  // 払った請求は、もう出てこない
  await page.getByRole('link', { name: '続けて送金する' }).click()
  await page.getByRole('tab', { name: /請求が来てる人/ }).click()
  await expect(page.getByText('届いている請求はありません')).toBeVisible()
})

test('友達（取引したことがある相手）を選ぶと、金額を入れてから確認画面に進む', async ({ page, browser, baseURL }) => {
  const friendContext = await browser.newContext({ baseURL })
  const friend = await createUser(friendContext.request, { displayName: 'E2E友達' })
  await friendContext.close()
  const user = await createUser(page.request, { displayName: 'E2E送る人', charge: 2000 })

  // 1回送金しておくと、友達に出る
  const sent = await page.request.post('/api/transfers', {
    data: { receiverUserCode: friend.userCode, amount: 100, requestId: crypto.randomUUID() },
  })
  expect(sent.ok(), '1回目の送金').toBeTruthy()

  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2E送る人 さん')).toBeVisible()
  await tab(page, '送金').click()

  // 請求が届いていないので、はじめは「友達」が選ばれている
  await expect(page.getByRole('tab', { name: '友達' })).toHaveAttribute('aria-selected', 'true')
  await shot(page, '61-transfer-friends', '送金：友達')
  await page.getByRole('button', { name: 'E2E友達' }).click()

  // 金額を入れる。「‹」で送金先の選択に戻れる
  await expect(page.getByRole('heading', { name: '金額を入力' })).toBeVisible()
  await page.getByRole('button', { name: '送金先の選択に戻る' }).click()
  await expect(page.getByRole('heading', { name: '送金', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'E2E友達' }).click()

  await page.getByLabel('金額（円）').fill('300')
  await page.getByRole('button', { name: '確認へ' }).click()
  await expect(page.getByRole('heading', { name: '送金確認' })).toBeVisible()
  await expect(page.locator('dl.summary')).toContainText('E2E友達')
  await expect(page.locator('dl.summary')).toContainText('300円')

  // 「戻って修正する」で、相手と金額を保ったまま金額の画面に戻る
  await page.getByRole('button', { name: '戻って修正する' }).click()
  await expect(page.getByLabel('金額（円）')).toHaveValue('300')
})
