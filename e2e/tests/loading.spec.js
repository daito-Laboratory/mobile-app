import { expect, test } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

// 指定した API の返事を、release() を呼ぶまで止める
async function hold(page, pathname) {
  let release
  const released = new Promise((resolve) => { release = resolve })
  await page.route((url) => url.pathname === pathname, async (route) => {
    await released
    await route.continue()
  })
  return () => release()
}

test('ホームは、名前と残高が届く前から出て、届いたところから置き換わる', async ({ page, request }) => {
  const user = await createUser(request, { charge: 3000 })
  const releaseHome = await hold(page, '/api/home')
  const releaseBalance = await hold(page, '/api/balance')
  await login(page, user.userCode, user.password)

  await expect(page.getByRole('link', { name: '設定', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '取引履歴を見る' })).toBeVisible()
  await expect(page.locator('.home-greeting .skeleton')).toBeVisible()
  await expect(page.getByText('該当者なし')).toHaveCount(0)
  await shot(page, 'loading-home', '読み込み中のホーム（名前・残高・相手だけグレーの枠）')

  releaseBalance()
  await expect(page.locator('.balance-amount')).toHaveText('3,000円')
  await expect(page.locator('.home-greeting .skeleton')).toBeVisible()
  releaseHome()
  await expect(page.getByText(`${user.displayName} さん`)).toBeVisible()
  await expect(page.locator('.skeleton')).toHaveCount(0)
})

test('ホームの情報が取れなくても、残高と設定は使える', async ({ page, request }) => {
  const user = await createUser(request, { charge: 3000 })
  await page.route((url) => url.pathname === '/api/home', (route) =>
    route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: '取得できませんでした（テスト）' }) }))
  await login(page, user.userCode, user.password)

  await expect(page.getByRole('alert')).toHaveText('取得できませんでした（テスト）')
  await expect(page.locator('.balance-amount')).toHaveText('3,000円')
  await expect(page.getByRole('link', { name: '設定', exact: true })).toBeVisible()
  await expect(page.locator('.skeleton')).toHaveCount(0)
})

test('ログインの確認中は、ホームの枠を見せずに「くるくる」だけを出す', async ({ page }) => {
  const release = await hold(page, '/api/users/me')
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText('読み込み中…')
  await expect(page.locator('.tab-bar')).toHaveCount(0)
  await shot(page, 'loading-start', '起動直後（ログインの確認中）')
  release()
  await expect(page.getByRole('button', { name: 'ログイン', exact: true })).toBeVisible()
})
