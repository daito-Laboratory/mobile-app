import { test, expect } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

test('グループを作成し、招待権限を付与・解除して退会する', async ({ page, request }) => {
  const owner = await createUser(request, { displayName: '幹事' })
  const member = await createUser(request, { displayName: '参加者' })
  const guest = await createUser(request, { displayName: '友人' })
  const second = await createUser(request, { displayName: '同級生' })
  await login(page, owner.userCode, owner.password)
  page.on('dialog', dialog => dialog.accept())
  await page.getByRole('link', { name: 'グループ', exact: true }).click()
  await page.getByRole('button', { name: 'グループを作成する' }).click()
  await page.getByLabel('グループ名').fill('旅行メンバー')
  const code = page.getByLabel('招待する人のユーザーID')
  await code.first().fill(member.userCode)
  const add = page.getByRole('button', { name: 'もう1人招待する' })
  await add.click()
  await code.nth(1).fill(second.userCode)
  await add.click()
  await page.getByRole('button', { name: '3人目を削除' }).click()
  await shot(page, 'groups-create', 'グループ名と最初のメンバーを入力', { mask: [code] })
  await page.getByRole('button', { name: 'グループを作成', exact: true }).click()
  await page.getByText('旅行メンバー（3人）').click()
  await expect(page.getByText('同級生', { exact: true })).toBeVisible()
  const permission = page.getByRole('checkbox', { name: `@${member.userCode} の招待権限` })
  await expect(permission).not.toBeChecked()
  await permission.click()
  await expect(permission).toBeChecked()
  await shot(page, 'groups-members', '管理者がメンバーに招待を許可', {
    mask: [page.locator('.group-card li small'), page.getByRole('status')],
  })

  await request.post('/api/auth/login', { data: { userCode: member.userCode, password: member.password } })
  const [group] = await (await request.get('/api/groups')).json()
  const url = `/api/groups/${group.id}/members`
  expect((await request.post(url, { data: { userCode: guest.userCode } })).status()).toBe(204)
  await permission.click()
  await expect(permission).not.toBeChecked()
  await expect(page.getByText('旅行メンバー（4人）')).toBeVisible()
  expect((await request.post(url, { data: { userCode: owner.userCode } })).status()).toBe(403)

  await page.getByRole('button', { name: 'グループを退会' }).click()
  await expect(page.getByText('参加しているグループはありません。')).toBeVisible()
  const [remaining] = await (await request.get('/api/groups')).json()
  expect(remaining.members.find(m => m.self).owner).toBe(true)
})
