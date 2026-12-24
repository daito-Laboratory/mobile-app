import { expect, test } from '@playwright/test'
import { createUser } from '../helpers.js'

test('一覧ではメモを隠し、開いた1件だけ新着とベルの件数から外す', async ({ page, request }) => {
  const receiver = await createUser(page.request)
  await createUser(request, { displayName: '送り主', charge: 2000 })
  for (const [amount, memo] of [[300, ''], [500, '昨日のランチ代']]) {
    await expect(await request.post('/api/transfers', {
      data: { receiverUserCode: receiver.userCode, amount, memo, requestId: crypto.randomUUID() },
    })).toBeOK()
  }
  await page.goto('/')
  const bell = count => page.getByRole('link', { name: count ? `お知らせ（未読 ${count} 件）` : 'お知らせ', exact: true })
  const unread = page.getByText('新着')
  const detail = page.getByRole('dialog')
  const open = amount => page.getByRole('button', { name: new RegExp(amount + '円') }).click()
  const close = () => detail.getByRole('button', { name: '閉じる' }).click()
  await bell(2).click()
  await expect(unread).toHaveCount(2)
  await expect(page.getByText('昨日のランチ代')).toHaveCount(0)
  await page.getByRole('link', { name: 'ホームに戻る' }).click()
  await bell(2).click()
  await open(500)
  await expect(detail).toContainText('昨日のランチ代')
  await close()
  await expect(unread).toHaveCount(1)
  await open(500)
  await expect(detail).toContainText('昨日のランチ代')
  await close()
  await page.getByRole('link', { name: 'ホームに戻る' }).click()
  await bell(1).click()
  await open(300)
  await expect(detail).not.toContainText('送金メモ')
  await close()
  await expect(unread).toHaveCount(0)
  await page.getByRole('link', { name: 'ホームに戻る' }).click()
  await expect(bell(0)).toBeVisible()
  await expect(page.locator('.notification-bell .count-badge')).toHaveCount(0)
})
