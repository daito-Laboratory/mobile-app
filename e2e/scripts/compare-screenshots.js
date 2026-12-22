// 変更前と変更後の画面（PNG）を、同じ名前どうしで比べる。
//
// 使い方：node scripts/compare-screenshots.js <変更前の画面の置き場所> <変更後の画面の置き場所> <結果の出力先>
//
// 出力先に、次の2つを作る。
//   result.json … 画面ごとの結果
//                  same    変更なし（1ピクセルも違わない）
//                  changed 変更あり（diffPercent に、違うピクセルの割合 %）
//                  new     新しい画面（変更前にはない）
//                 ほかに removed：変更前にあって、変更後にない画面の名前
//   <名前>.png  … 変更ありの画面の差分（違う場所を赤で示した画像）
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
  const diff = new PNG({ width: a.width, height: a.height })
  const count = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
    threshold: 0.1, // 文字のふちのわずかな違いは、同じとみなす
    alpha: 0.3, // 変わっていない部分は薄く表示して、違う場所（赤）を目立たせる
    diffColor: [255, 0, 0],
  })
  if (count === 0) {
    screens[name] = { status: 'same', diffPercent: 0 }
  } else {
    const percent = (count / (a.width * a.height)) * 100
    screens[name] = { status: 'changed', diffPercent: Math.max(0.01, Math.round(percent * 100) / 100) }
    fs.writeFileSync(path.join(outDir, `${name}.png`), PNG.sync.write(diff))
  }
}

const removed = before.filter((name) => !after.includes(name))
fs.writeFileSync(path.join(outDir, 'result.json'), `${JSON.stringify({ screens, removed }, null, 2)}\n`)

const count = (status) => Object.values(screens).filter((s) => s.status === status).length
console.log(`変更あり ${count('changed')} 件 / 新しい画面 ${count('new')} 件 / 変更なし ${count('same')} 件 / なくなった画面 ${removed.length} 件`)
