import { expect, test } from '@playwright/test'
import { createUser, tab } from '../helpers.js'

test('通常送金とかんたん送金で添えたメモを双方の履歴で読める', async ({ page, browser, baseURL }) => {
  const other = await browser.newContext({ baseURL })
  try {
    const receiver = await createUser(other.request, { displayName: '受取側' })
    await createUser(page.request, { charge: 5000 })
    const send = page.getByRole('button', { name: '送金する', exact: true })
    const memo = page.getByLabel('相手に送るメモ', { exact: true })
    const addMemo = page.getByRole('button', { name: '＋ メモを追加' })

    // かんたん送金で選べるように、メモなしの取引を先に作る。
    await expect(await page.request.post('/api/transfers', {
      data: { receiverUserCode: receiver.userCode, amount: 100, requestId: crypto.randomUUID() },
    })).toBeOK()
    await page.goto('/')
    await tab(page, '送金').click()
    await page.getByLabel('ユーザーIDまたは電話番号').fill(receiver.userCode)
    await page.getByRole('region', { name: '検索の結果' }).getByRole('button', { name: /受取側/ }).click()
    await page.getByLabel('金額（円）').fill('700')
    await page.getByRole('button', { name: '確認へ' }).click()
    await expect(addMemo).toBeVisible()
    await expect(memo).toBeHidden()
    await addMemo.click()
    await expect(memo).toBeFocused()
    await expect(page.getByText('0/100', { exact: true })).toBeVisible()
    await memo.fill('ランチ代')
    await expect(page.getByText('4/100', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: '戻って修正する' }).click()
    await page.getByRole('button', { name: '確認へ' }).click()
    await expect(memo).toHaveValue('ランチ代')
    await send.click()
    await page.getByRole('link', { name: 'ホームへ戻る' }).click()

    await page.locator('#quick-partner').click()
    await page.getByRole('option').filter({ hasText: '受取側' }).click()
    await send.click()
    await expect(addMemo).toBeVisible()
    await expect(memo).toBeHidden()
    await addMemo.click()
    await expect(memo).toHaveValue('')
    await memo.fill('お茶代')
    await send.click()
    await page.getByRole('link', { name: 'ホームへ戻る' }).click()

    const recipientPage = await other.newPage()
    await recipientPage.goto('/')
    for (const viewer of [page, recipientPage]) {
      await tab(viewer, '履歴').click()
      await expect(viewer.locator('.transaction-memo')).toHaveText(['メモ：お茶代', 'メモ：ランチ代'])
    }
  } finally {
    await other.close()
  }
})
