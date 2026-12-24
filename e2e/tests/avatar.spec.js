import { expect, test } from '@playwright/test'
import { createUser, login, shot, tab } from '../helpers.js'

// 自分のアイコン（docs/user-settings.md の「アイコン」）：設定画面で絵文字と色・写真を選ぶ。ほかの人の画面にも出る

// 2×2 の赤い PNG（写真のかわり。画面で 256×256 の JPEG にしてから送られる）
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGN4xiAERAwQCgAefgPhyeyLVQAAAABJRU5ErkJggg==',
  'base64',
)

// 設定画面のプロフィールのアイコン（決めたアイコンが読み込めると、画像が重なる）
const profileImage = (page) => page.locator('.profile-card .avatar-image.is-loaded')

test('絵文字と色・写真でアイコンを決めると、ほかの人の画面にも出て、頭文字に戻せる', async ({ page, browser, baseURL }) => {
  const user = await createUser(page.request, { displayName: 'E2Eアイコン' })
  await login(page, user.userCode, user.password)
  await expect(page.getByText('E2Eアイコン さん')).toBeVisible()
  await page.getByRole('link', { name: '設定', exact: true }).click()

  // はじめは頭文字（画像は重ならない）
  await expect(page.locator('.profile-card .avatar')).toHaveText('E')
  await expect(profileImage(page)).toHaveCount(0)

  // 絵文字と色を選んで保存する
  await page.getByRole('button', { name: 'アイコンを変更する' }).click()
  await page.getByRole('button', { name: '絵文字 🐱' }).click()
  await page.getByRole('button', { name: '色 緑' }).click()
  await expect(page.getByRole('button', { name: '絵文字 🐱' })).toHaveAttribute('aria-pressed', 'true')
  await shot(page, '90-avatar-editor', '設定：アイコンを決める（絵文字と色）', {
    mask: [page.locator('.profile-card .profile-code')],
  })
  await page.getByRole('button', { name: '保存する' }).click()
  await expect(page.getByRole('status')).toHaveText('アイコンを変更しました')
  await expect(profileImage(page)).toBeVisible()
  const emoji = await page.request.get(`/api/users/${user.userCode}/avatar`)
  expect(emoji.headers()['content-type']).toContain('image/svg+xml')

  // もう一度開くと、選んだものが選ばれている
  await page.getByRole('button', { name: 'アイコンを変更する' }).click()
  await expect(page.getByRole('button', { name: '色 緑' })).toHaveAttribute('aria-pressed', 'true')

  // 写真を選んで保存する
  await page.getByLabel('写真のファイル').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByRole('button', { name: '絵文字 🐱' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: '保存する' }).click()
  await expect(page.getByRole('status')).toHaveText('アイコンを変更しました')
  await expect(profileImage(page)).toBeVisible()
  const photo = await page.request.get(`/api/users/${user.userCode}/avatar`)
  expect(photo.headers()['content-type']).toContain('image/jpeg')

  // ほかの人が送金画面で探すと、決めたアイコンが出る
  const otherContext = await browser.newContext({ baseURL })
  const otherPage = await otherContext.newPage()
  const other = await createUser(otherContext.request, { displayName: 'E2E見る人' })
  await login(otherPage, other.userCode, other.password)
  await expect(otherPage.getByText('E2E見る人 さん')).toBeVisible()
  await tab(otherPage, '送金').click()
  await otherPage.getByLabel('ユーザーIDまたは電話番号').fill(user.userCode)
  const result = otherPage.getByRole('region', { name: '検索の結果' })
  await expect(result.locator('.avatar-image.is-loaded')).toBeVisible()
  await otherContext.close()

  // 頭文字に戻す
  await page.getByRole('button', { name: 'アイコンを変更する' }).click()
  await page.getByRole('button', { name: '頭文字に戻す' }).click()
  await page.getByRole('button', { name: '保存する' }).click()
  await expect(page.getByRole('status')).toHaveText('アイコンを変更しました')
  await expect(profileImage(page)).toHaveCount(0)
  await expect(page.locator('.profile-card .avatar')).toHaveText('E')
  const reset = await page.request.get(`/api/users/${user.userCode}/avatar`)
  expect(reset.status()).toBe(404)
})

test('用意していない絵文字や、JPEG でないファイルは、API が受け付けない', async ({ page }) => {
  await createUser(page.request)

  const badEmoji = await page.request.put('/api/users/me/avatar', { data: { emoji: '<b>', color: '#e60012' } })
  expect(badEmoji.status()).toBe(400)
  const badColor = await page.request.put('/api/users/me/avatar', { data: { emoji: '🐱', color: '#123456' } })
  expect(badColor.status()).toBe(400)
  const notJpeg = await page.request.put('/api/users/me/avatar/image', {
    multipart: { image: { name: 'a.png', mimeType: 'image/png', buffer: PNG } },
  })
  expect(notJpeg.status()).toBe(400)
})
