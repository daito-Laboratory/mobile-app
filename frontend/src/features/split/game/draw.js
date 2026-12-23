// 勝負の絵（canvas）。競馬とルーレットで使う部品
// canvas の中では CSS の変数を使えないので、絵の色はここにまとめて書く

/** 参加者の色（馬の帽子・ルーレットのマス・番号の札）。10人を超えたら繰り返す */
const PLAYER_COLORS = [
  '#1f5fd0', '#d98200', '#0a7d5a', '#7a3fb8', '#30363d', '#0e7c93', '#a8327d', '#7b5a1e', '#4a6a2a', '#5c6675',
]
const COAT_COLORS = ['#8a5230', '#5b3420', '#b87a45', '#3c2a22', '#a39a92']
const SELF_COLOR = '#e60000' // --color-primary と同じ
const HIGHLIGHT = '#ffe14d'

export const playerColor = (lane) => PLAYER_COLORS[lane % PLAYER_COLORS.length]

/** canvas を表示の幅に合わせる。くっきり出すため、画面の細かさの分だけ大きく描く */
export function fitCanvas(canvas, height) {
  const width = canvas.clientWidth
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.style.height = `${height}px`
  canvas.width = width * ratio
  canvas.height = height * ratio
  const c = canvas.getContext('2d')
  c.setTransform(ratio, 0, 0, ratio, 0, 0)
  return [c, width]
}

/** 同じ番号なら毎回同じ並びになる乱数（0〜1）。だれが見ても同じレースにするために使う（結果はサーバーが決める） */
export function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function setFont(c, size, weight = 700) {
  c.font = `${weight} ${size}px system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif`
}

/** 幅に入らない名前は、うしろを「…」にする */
function fitText(c, text, maxWidth) {
  if (c.measureText(text).width <= maxWidth) return text
  let chars = [...text]
  while (chars.length > 1 && c.measureText(`${chars.join('')}…`).width > maxWidth) chars = chars.slice(0, -1)
  return `${chars.join('')}…`
}

function centerText(c, text, x, y) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}

// 脚1本。phase で前後に振る
function drawLeg(c, hipX, phase, coat, far) {
  const swing = Math.sin(phase) * 0.85
  const bend = swing - Math.max(0, Math.cos(phase)) * 1.1
  const kneeX = hipX + Math.sin(swing) * 11
  const kneeY = -18 + Math.cos(swing) * 9
  const footX = kneeX + Math.sin(bend) * 10
  const footY = kneeY + Math.cos(bend) * 9
  const line = (color, width) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(hipX, -20)
    c.lineTo(kneeX, kneeY)
    c.lineTo(footX, footY)
    c.stroke()
  }
  line(coat, 3.8)
  if (far) line('rgb(0 0 0 / 0.28)', 3.8) // 奥の脚は暗くする
  c.strokeStyle = '#1c1512' // ひづめ
  c.lineWidth = 3.4
  c.beginPath()
  c.moveTo(footX, footY)
  c.lineTo(footX + 1.5, footY + 0.4)
  c.stroke()
}

/** 馬と騎手。(x, y) は足もと。back なら左向き（逆走）、graze（0〜1）は頭を下げて草を食べる度合い、still は立ち止まっている */
export function drawHorse(c, { x, y, scale, phase, lane, back = false, graze = 0, still = false }) {
  const coat = COAT_COLORS[lane % COAT_COLORS.length]
  const silk = playerColor(lane)
  const leg = (hipX, offset, far) => drawLeg(c, hipX, still ? Math.PI : phase + offset, coat, far) // Math.PI は脚をまっすぐ下ろした形
  c.save()
  c.translate(x, y)
  c.scale(back ? -scale : scale, scale)
  c.fillStyle = 'rgb(0 0 0 / 0.2)'
  c.beginPath()
  c.ellipse(0, 0, 27, 3.5, 0, 0, 7)
  c.fill()
  if (!still) {
    c.translate(0, -Math.abs(Math.sin(phase)) * 3)
    c.rotate(Math.sin(phase) * 0.05)
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'

  leg(-14, 0.5, true)
  leg(13, 3.4, true)
  // しっぽ
  c.strokeStyle = '#241812'
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(-21, -27)
  c.quadraticCurveTo(-31, -30 + Math.sin(phase) * 3, -37, -21 + Math.sin(phase + 1) * 4)
  c.stroke()
  // 胴
  c.fillStyle = coat
  c.beginPath()
  c.ellipse(-1, -24, 22, 9.5, -0.04, 0, 7)
  c.fill()
  c.fillStyle = 'rgb(0 0 0 / 0.16)' // 腹の影
  c.beginPath()
  c.ellipse(-1, -20, 20, 5, -0.04, 0, 7)
  c.fill()
  // 首・頭・耳・たてがみ・目（草を食べるときは、首の付け根から下げる）
  c.save()
  c.translate(13, -27)
  c.rotate(graze * 1.25)
  c.translate(-13, 27)
  c.fillStyle = coat
  c.beginPath()
  c.moveTo(9, -30)
  c.quadraticCurveTo(20, -36, 26, -46)
  c.lineTo(34, -40)
  c.quadraticCurveTo(28, -26, 18, -19)
  c.fill()
  c.beginPath()
  c.moveTo(25, -47)
  c.lineTo(31, -48)
  c.lineTo(45, -36)
  c.quadraticCurveTo(45, -31, 40, -32)
  c.lineTo(28, -37)
  c.fill()
  c.beginPath()
  c.moveTo(26, -46)
  c.lineTo(27, -53)
  c.lineTo(31, -47)
  c.fill()
  c.strokeStyle = '#241812'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(25, -47)
  c.quadraticCurveTo(17, -40, 10, -32)
  c.stroke()
  c.fillStyle = '#111'
  c.beginPath()
  c.arc(33.4, -42.5, 1.3, 0, 7)
  c.fill()
  c.restore()
  leg(-10, 0, false)
  leg(16, 2.9, false)
  // 番号
  c.fillStyle = '#fff'
  c.beginPath()
  c.roundRect(-12, -33, 17, 13, 2)
  c.fill()
  c.fillStyle = silk
  setFont(c, 10, 800)
  c.save() // 左向きでも、番号は裏返さない
  c.translate(-3.5, -26)
  if (back) c.scale(-1, 1)
  centerText(c, String(lane + 1), 0, 0)
  c.restore()
  // 騎手（足・体・腕・顔・帽子）
  c.strokeStyle = '#fff'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(-2, -36)
  c.lineTo(6, -31)
  c.lineTo(3, -25)
  c.stroke()
  c.strokeStyle = silk
  c.lineWidth = 8.5
  c.beginPath()
  c.moveTo(-3, -38)
  c.lineTo(6, -46)
  c.stroke()
  c.lineWidth = 3.4
  c.beginPath()
  c.moveTo(6, -45)
  c.lineTo(16, -38)
  c.stroke()
  c.fillStyle = '#f0c8a4'
  c.beginPath()
  c.arc(11, -51, 4, 0, 7)
  c.fill()
  c.fillStyle = silk
  c.beginPath()
  c.arc(10.5, -52.5, 4.8, 2.9, 6.6)
  c.fill()
  c.restore()
}

/** 馬のうしろに付ける名前の札。自分は赤い「あなた」。馬が画面の外に出たら、端に残して「◀」「▶」を付ける */
export function drawNameTag(c, { x, y, name, self, lane, width }) {
  setFont(c, 13)
  const label = self ? 'あなた' : fitText(c, name, 84)
  const text = x < -40 ? `◀ ${label}` : x > width ? `${label} ▶` : label
  const w = c.measureText(text).width + 16
  const center = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, x))
  c.fillStyle = self ? SELF_COLOR : playerColor(lane)
  c.beginPath()
  c.roundRect(center - w / 2, y - 10, w, 20, 10)
  c.fill()
  c.fillStyle = '#fff'
  centerText(c, text, center, y + 0.5)
}

/** 競馬場。camera の分だけ景色が左へ流れる。selfLane のコースは明るくする */
export function drawCourse(c, { width, height, sky, camera, lanes, laneHeight, selfLane }) {
  const gradient = c.createLinearGradient(0, 0, 0, sky)
  gradient.addColorStop(0, '#7cc4ee')
  gradient.addColorStop(1, '#e3f4fb')
  c.fillStyle = gradient
  c.fillRect(0, 0, width, sky)
  c.fillStyle = '#fff'
  for (let i = 0; i < 4; i++) {
    const x = ((((i * 170 - camera * 0.04) % 680) + 680) % 680) - 80
    const y = 20 + (i % 2) * 12
    c.beginPath()
    c.ellipse(x, y, 30, 8, 0, 0, 7)
    c.ellipse(x + 16, y - 5, 17, 9, 0, 0, 7)
    c.fill()
  }
  // 丘とスタンド（観客）
  const crowd = ['#c0392b', '#2c6fbb', '#e2a93b', '#fff', '#4b5563']
  for (let x = -((camera * 0.25) % 300) - 300; x < width; x += 300) {
    c.fillStyle = '#5f9f6a'
    c.beginPath()
    c.ellipse(x + 245, sky, 70, 26, 0, 0, 7)
    c.fill()
    c.fillStyle = '#d6dbe0'
    c.fillRect(x, sky - 36, 170, 36)
    c.fillStyle = SELF_COLOR
    c.beginPath()
    c.moveTo(x - 8, sky - 44)
    c.lineTo(x + 182, sky - 52)
    c.lineTo(x + 182, sky - 46)
    c.lineTo(x - 8, sky - 38)
    c.fill()
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 16; i++) {
        c.fillStyle = crowd[(i * 7 + row * 3) % crowd.length]
        c.beginPath()
        c.arc(x + 9 + i * 10, sky - 28 + row * 10, 3, 0, 7)
        c.fill()
      }
    }
  }
  // 芝とコースの線
  c.fillStyle = '#3f9a4b'
  c.fillRect(0, sky, width, height - sky)
  c.fillStyle = '#48a855'
  for (let x = -(camera % 120); x < width; x += 120) c.fillRect(x, sky, 60, height - sky)
  const top = sky + 14
  if (selfLane >= 0) {
    c.fillStyle = 'rgb(255 255 255 / 0.34)'
    c.fillRect(0, top + selfLane * laneHeight, width, laneHeight)
  }
  c.fillStyle = 'rgb(255 255 255 / 0.4)'
  for (let i = 1; i < lanes; i++) c.fillRect(0, top + i * laneHeight, width, 1)
  // 柵
  c.fillStyle = '#fff'
  for (const y of [sky + 1, height - 13]) {
    c.fillRect(0, y, width, 4)
    for (let x = -(camera % 60); x < width; x += 60) c.fillRect(x, y, 4, 13)
  }
}

/** スタートの線とゲート。open になると、前の扉がなくなる */
export function drawStart(c, { x, sky, height, lanes, laneHeight, open }) {
  c.fillStyle = '#fff'
  c.fillRect(x, sky + 5, 7, height - sky - 18)
  c.fillStyle = '#1f5fd0'
  c.fillRect(x - 40, sky - 26, 88, 24)
  c.fillStyle = '#fff'
  setFont(c, 15, 800)
  centerText(c, 'スタート', x + 4, sky - 13.5)
  for (let i = 0; i <= lanes; i++) {
    const y = sky + 14 + i * laneHeight
    c.fillStyle = '#e8ebee' // 馬と馬の間の仕切り
    c.fillRect(x - 92, y - 3, 99, 5)
    c.fillStyle = '#9aa3ad'
    c.fillRect(x - 92, y + 2, 99, 2)
    if (open || i === lanes) continue
    for (let k = 0; k * 9 < laneHeight - 8; k++) { // 赤と白の扉
      c.fillStyle = k % 2 ? '#fff' : SELF_COLOR
      c.fillRect(x, y + 4 + k * 9, 7, 9)
    }
  }
}

/** スタート前の「3・2・1」と「スタート！」 */
export function drawCountdown(c, { text, width, y, pulse }) {
  c.save()
  c.translate(width / 2, y)
  c.scale(1 + pulse * 0.5, 1 + pulse * 0.5)
  setFont(c, text.length > 1 ? 46 : 88, 900)
  c.lineJoin = 'round'
  c.lineWidth = 12
  c.strokeStyle = SELF_COLOR
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.strokeText(text, 0, 0)
  c.fillStyle = '#fff'
  c.fillText(text, 0, 0)
  c.restore()
}

/** 馬の上に出す一言（ハプニングのとき） */
export function drawBubble(c, { x, y, text, width }) {
  setFont(c, 13, 800)
  const w = c.measureText(text).width + 16
  const center = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, x))
  c.fillStyle = HIGHLIGHT
  c.beginPath()
  c.roundRect(center - w / 2, y - 11, w, 22, 8)
  c.fill()
  c.fillStyle = '#1f2328'
  centerText(c, text, center, y + 0.5)
}

/** 猛ダッシュの炎と、流れる線 */
export function drawDash(c, { x, y, scale, time }) {
  for (let i = 0; i < 4; i++) {
    const flick = Math.sin(time * 40 + i * 2) * 4
    c.fillStyle = i < 2 ? '#ff7a1a' : HIGHLIGHT
    c.beginPath()
    c.moveTo(x - 22 * scale, y - (30 - i * 6) * scale)
    c.lineTo(x - (58 - i * 6 + flick) * scale, y - (25 - i * 4) * scale)
    c.lineTo(x - 22 * scale, y - (20 - i * 4) * scale)
    c.fill()
  }
}

/** バテたときの汗 */
export function drawSweat(c, { x, y, scale, time }) {
  c.fillStyle = '#9fdcff'
  for (let i = 0; i < 3; i++) {
    const fall = (time * 3 + i / 3) % 1
    c.beginPath()
    c.arc(x + (34 - i * 12 - fall * 8) * scale, y - (56 - fall * 22) * scale, 2.6 * scale, 0, 7)
    c.fill()
  }
}

/** 先頭がゴールするまでの距離 */
export function drawDistance(c, { text, width }) {
  setFont(c, 13, 800)
  const w = c.measureText(text).width + 18
  c.fillStyle = 'rgb(31 35 40 / 0.85)'
  c.beginPath()
  c.roundRect(width - w - 8, 8, w, 24, 12)
  c.fill()
  c.fillStyle = '#fff'
  centerText(c, text, width - w / 2 - 8, 20.5)
}

export function drawGoal(c, { x, sky, height }) {
  for (let y = sky + 5, i = 0; y < height - 12; y += 8, i++) {
    c.fillStyle = i % 2 ? '#fff' : '#111'
    c.fillRect(x, y, 6, 8)
    c.fillStyle = i % 2 ? '#111' : '#fff'
    c.fillRect(x + 6, y, 6, 8)
  }
  c.fillStyle = SELF_COLOR
  c.fillRect(x - 26, sky - 26, 64, 24)
  c.fillStyle = '#fff'
  setFont(c, 15, 800)
  centerText(c, 'ゴール', x + 6, sky - 13.5)
}

/** ルーレットの円盤。people は { name, self }。names を false にすると、名前を出さない（選ぶ画面の小さい絵） */
export function drawWheel(c, { x, y, radius, people, rotation, names = true }) {
  const angle = (Math.PI * 2) / people.length
  c.save()
  c.translate(x, y)
  c.fillStyle = 'rgb(0 0 0 / 0.14)'
  c.beginPath()
  c.arc(0, 6, radius + 11, 0, 7)
  c.fill()
  c.fillStyle = '#7d1010'
  c.beginPath()
  c.arc(0, 0, radius + 11, 0, 7)
  c.fill()
  c.rotate(rotation)
  const sector = (i, r) => {
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, r, i * angle, (i + 1) * angle)
    c.closePath()
  }
  people.forEach((_, i) => {
    sector(i, radius)
    c.fillStyle = playerColor(i)
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 2
    c.stroke()
  })
  const self = people.findIndex((p) => p.self)
  if (names && self >= 0) {
    sector(self, radius - 3)
    c.fillStyle = 'rgb(255 255 255 / 0.2)'
    c.fill()
    c.strokeStyle = HIGHLIGHT
    c.lineWidth = 6
    c.stroke()
  }
  if (names) {
    const size = people.length > 8 ? 13 : 18
    const maxWidth = Math.min(120, radius * 0.64 * angle - 10)
    people.forEach((person, i) => {
      c.save()
      c.rotate((i + 0.5) * angle)
      c.translate(radius * 0.64, 0)
      c.rotate(Math.PI / 2)
      c.fillStyle = '#fff'
      setFont(c, size, 800)
      centerText(c, fitText(c, person.name, maxWidth), 0, 0)
      if (person.self) {
        c.fillStyle = HIGHLIGHT
        setFont(c, 13, 800)
        centerText(c, 'あなた', 0, -21)
      }
      c.restore()
    })
  }
  c.fillStyle = '#ffe9b0'
  for (let i = 0; i < 20; i++) {
    c.beginPath()
    c.arc(Math.cos((i * Math.PI) / 10) * (radius + 5.5), Math.sin((i * Math.PI) / 10) * (radius + 5.5), 2.4, 0, 7)
    c.fill()
  }
  c.restore()
  c.fillStyle = '#fff'
  c.beginPath()
  c.arc(x, y, radius * 0.2, 0, 7)
  c.fill()
  c.fillStyle = SELF_COLOR
  c.beginPath()
  c.arc(x, y, radius * 0.14, 0, 7)
  c.fill()
}

/** 上から円盤を指す針 */
export function drawPointer(c, { x, y, scale, tilt = 0 }) {
  c.save()
  c.translate(x, y)
  c.rotate(tilt)
  c.scale(scale, scale)
  c.fillStyle = '#1f2328'
  c.beginPath()
  c.moveTo(0, 24)
  c.lineTo(-13, -4)
  c.quadraticCurveTo(0, -14, 13, -4)
  c.fill()
  c.fillStyle = HIGHLIGHT
  c.beginPath()
  c.arc(0, -1, 4, 0, 7)
  c.fill()
  c.restore()
}

/** ルーレットの背景（中心から広がる光） */
export function drawRays(c, { width, height }) {
  c.fillStyle = '#fdeaea'
  c.fillRect(0, 0, width, height)
  c.fillStyle = '#fff5f5'
  for (let i = 0; i < 12; i++) {
    c.beginPath()
    c.moveTo(width / 2, height / 2)
    c.arc(width / 2, height / 2, width, (i * Math.PI) / 6, (i * Math.PI) / 6 + 0.26)
    c.fill()
  }
}
