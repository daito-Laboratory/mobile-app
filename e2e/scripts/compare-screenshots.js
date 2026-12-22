// 変更前と変更後の画面（PNG）を、同じ名前どうしで比べる。
//
// 使い方：node scripts/compare-screenshots.js <変更前の画面の置き場所> <変更後の画面の置き場所> <結果の出力先>
//
// 出力先に result.json を作る。画面ごとの結果：
//   same    変更なし（1ピクセルも違わない）
//   changed 変更あり（diffPercent に、違うピクセルの割合 %）
//   new     新しい画面（変更前にはない）
// ほかに removed：変更前にあって、変更後にない画面の名前。
// 「どの画面が変わったか」を判定するだけで、差分の画像は作らない（コードの差分は PR の Files changed で見られる）。
//
// CI（.github/workflows/e2e.yml の compare）が使う。比べるだけで、何も書き換えない。

import fs from 'node:fs'
import path from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

const [beforeDir, afterDir, outDir] = process.argv.slice(2)
if (!beforeDir || !afterDir || !outDir) {
  console.error('使い方: node scripts/compare-screenshots.js <変更前> <変更後> <出力先>')
  process.exit(2)
}

// 画面の名前（ファイル名から .png を除いたもの）の一覧。半角英数・ハイフン・アンダーバーだけを受け付ける
const names = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => /^[0-9A-Za-z_-]+\.png$/.test(f))
        .map((f) => f.slice(0, -4))
        .sort()
    : []

const read = (dir, name) => PNG.sync.read(fs.readFileSync(path.join(dir, `${name}.png`)))

const before = names(beforeDir)
const after = names(afterDir)
fs.mkdirSync(outDir, { recursive: true })

const screens = {}
for (const name of after) {
  if (!before.includes(name)) {
    screens[name] = { status: 'new', diffPercent: null }
    continue
  }
  const a = read(beforeDir, name)
  const b = read(afterDir, name)
  if (a.width !== b.width || a.height !== b.height) {
    // 画面の大きさが違う（ページの長さが変わった）ときは、重ねて比べられないので、全体が変わったとする
    screens[name] = { status: 'changed', diffPercent: 100, note: '画面の大きさが違う' }
    continue
  }
  // 差分の画像は使わないので、出力先に null を渡す（数えるだけ）
  const count = pixelmatch(a.data, b.data, null, a.width, a.height, {
    threshold: 0.1, // 文字のふちのわずかな違いは、同じとみなす
  })
  if (count === 0) {
    screens[name] = { status: 'same', diffPercent: 0 }
  } else {
    const percent = (count / (a.width * a.height)) * 100
    screens[name] = { status: 'changed', diffPercent: Math.max(0.01, Math.round(percent * 100) / 100) }
  }
}

const removed = before.filter((name) => !after.includes(name))
fs.writeFileSync(path.join(outDir, 'result.json'), `${JSON.stringify({ screens, removed }, null, 2)}\n`)

const count = (status) => Object.values(screens).filter((s) => s.status === status).length
console.log(`変更あり ${count('changed')} 件 / 新しい画面 ${count('new')} 件 / 変更なし ${count('same')} 件 / なくなった画面 ${removed.length} 件`)
