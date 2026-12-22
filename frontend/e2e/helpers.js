import path from 'node:path'
import { expect, test } from '@playwright/test'

/**
 * 今の画面をスクショに残す。
 * test-results/screenshots/ に保存し、レポートにも title の名前で載せる。
 * 読み込み中の画面を撮らないよう、呼ぶ前に、出るはずの文字を expect で待つこと。
 */
export async function snap(page, fileName, title) {
  await test.step(`スクショ：${title}`, async () => {
    const info = test.info()
    const file = path.join(info.project.outputDir, 'screenshots', `${fileName}.png`)
    await page.screenshot({ path: file, fullPage: true, animations: 'disabled' })
    await info.attach(title, { path: file, contentType: 'image/png' })
  })
}

/** デモユーザー（db/init/02_seed.sql）でログインし、ホームが出るまで待つ。ログインが必要な画面のテストの最初に呼ぶ。 */
export async function login(page, userCode = 'alice') {
  await page.goto('/login')
  await page.getByLabel('ユーザーID').fill(userCode)
  await page.getByLabel('パスワード').fill('password123')
  await page.getByRole('button', { name: 'ログイン' }).click()
  await expect(page).toHaveURL('/')
}
