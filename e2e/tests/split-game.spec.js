import { expect, test } from '@playwright/test'
import { createUser, login, shot } from '../helpers.js'

// 3人のグループに、割り勘「京都旅行」と支払い「夕食 9,000円」（幹事が立て替え）を用意する
async function setup(request) {
  const member = await createUser(request, { displayName: '参加者' })
  const friend = await createUser(request, { displayName: '友人' })
  const owner = await createUser(request, { displayName: '幹事' })
  const userCodes = [owner, member, friend].map((user) => user.userCode)
  expect((await request.post('/api/groups', { data: { name: '旅行メンバー', userCodes: userCodes.slice(1) } })).status()).toBe(204)
  const [group] = await (await request.get('/api/groups')).json()
  const { id } = await (await request.post(`/api/groups/${group.id}/splits`, { data: { title: '京都旅行' } })).json()
  const added = await request.post(`/api/splits/${id}/expenses`, {
    data: { purpose: '夕食', amount: 9000, payerUserCode: owner.userCode, participantUserCodes: userCodes },
  })
  expect(added.status(), '支払いの追加').toBe(204)
  return { owner, friend, id }
}

async function openSplit(page, user, id) {
  await login(page, user.userCode, user.password)
  await expect(page.getByRole('link', { name: '取引履歴を見る' })).toBeVisible()
  await page.goto(`/payment/splits/${id}`)
  await expect(page.getByText('支払い（1件）')).toBeVisible()
}

test('競馬で勝負すると、おごる人が決まって精算が変わり、ほかの人も同じ結果を見られる', async ({ page, request, browser }) => {
  const { owner, friend, id } = await setup(request)
  await openSplit(page, owner, id)
  await page.getByRole('button', { name: '勝負する' }).click()
  const game = page.getByRole('dialog', { name: '夕食 9,000円' })
  await expect(game.getByRole('listitem')).toHaveCount(3)
  await shot(page, '64-split-game', '割り勘：支払いの勝負（競馬かルーレットを選ぶ）')

  // 競馬：最後まで待たずに結果へ
  await game.getByRole('button', { name: /競馬で勝負/ }).click()
  await expect(game.getByRole('img', { name: '競馬のレース' })).toBeVisible()
  await expect(game.locator('.game-status strong').first()).toHaveText(/^(幹事|参加者|友人)$/, { timeout: 10_000 }) // スタート前の「3・2・1」のあとに、先頭の人が出る
  await game.getByRole('button', { name: '結果までとばす' }).click()
  const result = await game.getByText(/のおごり$/).textContent()
  await expect(game.getByRole('list', { name: '順位' }).getByRole('listitem').last()).toContainText('ビリ')
  await expect(game.getByRole('list', { name: '順位' }).getByRole('listitem').last()).toContainText(result.replace('のおごり', ''))

  // 割り勘に戻ると、負けた人が全額を払う精算になる。編集はできず、もう一度勝負もできない
  await game.getByRole('button', { name: '割り勘に戻る' }).click()
  await expect(page.getByText(`勝負で決定：${result}`)).toBeVisible()
  const loser = result.replace('のおごり', '')
  if (loser === '幹事') await expect(page.getByText('精算はありません')).toBeVisible()
  else await expect(page.locator('.split-settlements > li')).toHaveText([`${loser} → 幹事9,000円`])
  await expect(page.getByRole('button', { name: '編集' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '勝負する' })).toHaveCount(0)

  // 友人の画面からも、同じ結果を見られる
  const other = await (await browser.newContext()).newPage()
  await openSplit(other, friend, id)
  await other.getByRole('button', { name: '勝負を見る' }).click()
  const race = other.getByRole('img', { name: '競馬のレース' })
  await expect.poll(() => race.evaluate((canvas) => canvas.width), { message: '競馬の絵の幅' }).toBeGreaterThan(300)
  await other.getByRole('button', { name: '結果までとばす' }).click()
  await expect(other.getByRole('dialog').getByText(result)).toBeVisible()
  await other.context().close()
})

test('2人が別々に「勝負する」を押しても、同じ結果になる', async ({ page, request, browser }) => {
  const { owner, friend, id } = await setup(request)
  const other = await (await browser.newContext()).newPage()
  await openSplit(page, owner, id)
  await openSplit(other, friend, id)

  // 幹事は競馬、友人はルーレットを押す。先に始まった幹事の競馬が、友人の画面にも出る
  const results = []
  for (const [screen, kind] of [[page, '競馬'], [other, 'ルーレット']]) {
    await screen.getByRole('button', { name: '勝負する' }).click()
    await screen.getByRole('button', { name: new RegExp(`${kind}で勝負`) }).click()
    await expect(screen.getByRole('img', { name: '競馬のレース' })).toBeVisible()
    await screen.getByRole('button', { name: '結果までとばす' }).click()
    results.push(await screen.getByRole('dialog').getByRole('listitem').allTextContents())
  }
  expect(results[1]).toEqual(results[0])
  await other.context().close()
})

test('ルーレットで勝負できる', async ({ page, request }) => {
  const { owner, id } = await setup(request)
  await openSplit(page, owner, id)
  await page.getByRole('button', { name: '勝負する' }).click()
  await page.getByRole('button', { name: /ルーレットで勝負/ }).click()
  await expect(page.getByRole('img', { name: 'ルーレット' })).toBeVisible()
  await expect(page.getByText('3人に1人')).toBeVisible()
  await page.getByRole('button', { name: '結果までとばす' }).click()
  await expect(page.getByRole('dialog').getByText(/のおごり$/)).toBeVisible()
})

test('ほかの人が金額を直していたら、勝負は始まらない', async ({ page, request }) => {
  const { owner, id } = await setup(request)
  await openSplit(page, owner, id)
  const [expense] = (await (await request.get(`/api/splits/${id}`)).json()).expenses
  const edited = await request.put(`/api/splits/${id}/expenses/${expense.id}`, {
    data: {
      purpose: '夕食',
      amount: 90000,
      payerUserCode: owner.userCode,
      participantUserCodes: expense.participants.map((person) => person.userCode),
    },
  })
  expect(edited.status(), '金額の変更').toBe(204)

  await page.getByRole('button', { name: '勝負する' }).click()
  await page.getByRole('button', { name: /競馬で勝負/ }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('支払いの内容が変わりました')
  await page.getByRole('button', { name: '閉じる' }).click()
  await expect(page.locator('.split-total__amount')).toHaveText('90,000円')
  await expect(page.getByRole('button', { name: '勝負する' })).toBeVisible()
})
