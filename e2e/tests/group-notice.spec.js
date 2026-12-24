import { test, expect } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

test('グループに追加されるとお知らせが届き、押すとそのグループが開いて既読になる', async ({ page, request }) => {
  const friend = await createUser(request, { displayName: '友人' })
  const member = await createUser(request, { displayName: '参加者' })
  // 最後に作った人（幹事）でログインした状態になる
  await createUser(request, { displayName: '幹事' })

  // グループの作成と、あとからの追加の両方でお知らせが届く
  for (const [name, first] of [['旅行メンバー', member], ['ランチ会', friend]]) {
    const created = await request.post('/api/groups', { data: { name, userCodes: [first.userCode] } })
    expect(created.status()).toBe(204)
  }
  const lunch = (await (await request.get('/api/groups')).json()).find((group) => group.name === 'ランチ会')
  const invite = () => request.post(`/api/groups/${lunch.id}/members`, { data: { userCode: member.userCode } })
  expect((await invite()).status()).toBe(204)
  expect((await invite()).status()).toBe(409) // 参加済みなら、お知らせも増えない
  // 追加した本人には届かない
  expect(await (await request.get('/api/notifications/unread-count')).json()).toEqual({ count: 0 })

  // 一覧の2回目の取得（StrictMode）が遅れても、「新着」が消えない
  let fetched = 0
  await page.route('**/api/notifications', async (route) => {
    if (++fetched === 2) await new Promise((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await login(page, member.userCode, member.password)
  await page.getByRole('link', { name: 'お知らせ（未読 2 件）' }).click()
  await expect(page.getByRole('button', { name: '幹事 さんがグループ「ランチ会」に追加しました' })).toBeVisible()
  await expect.poll(() => fetched).toBe(2)
  await page.waitForLoadState('networkidle')
  await expect(page.getByText('新着')).toHaveCount(2)
  const notice = page.getByRole('button', { name: '幹事 さんがグループ「旅行メンバー」に追加しました' })
  await shot(page, 'group-notice', 'グループに追加されたお知らせ', {
    mask: [page.locator('time')], style: 'time { display: inline-block; min-width: 12em; }',
  })

  // 押したグループだけが開いている
  await notice.click()
  await page.getByRole('dialog').getByRole('link', { name: 'グループを開く' }).click()
  await expect(page).toHaveURL(/\/payment\/groups$/)
  const card = page.locator('.group-card', { hasText: '旅行メンバー' })
  await expect(card.locator('details')).toHaveAttribute('open')
  await expect(page.locator('.group-card details[open]')).toHaveCount(1)
  await shot(page, 'group-notice-open', 'お知らせから開いたグループ', {
    mask: [page.locator('.group-card details[open] li small')],
    style: '.group-card li small { display: inline-block; width: 10em; }',
  })

  // 退会後もお知らせを読めるが、グループには移動できない
  page.on('dialog', (dialog) => dialog.accept())
  await card.getByRole('button', { name: 'グループを退会' }).click()
  await expect(page.getByRole('status')).toContainText('退会しました')
  await page.goto('/notifications')
  await expect(page.getByText('幹事 さんがグループ「旅行メンバー」に追加しました')).toBeVisible()
  await notice.click()
  const detail = page.getByRole('dialog')
  await expect(detail).toContainText('旅行メンバー')
  await expect(detail.getByRole('link')).toHaveCount(0)

  // 一覧を開いただけでは、押していない「ランチ会」は未読のまま残る（押した「旅行メンバー」だけ既読）
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'お知らせ（未読 1 件）' })).toBeVisible()
})
