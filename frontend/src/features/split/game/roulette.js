import { drawPointer, drawRays, drawWheel, fitCanvas, seededRandom } from './draw.js'

const WAIT_SECONDS = 0.7
const SPIN_SECONDS = 8.5
const TURNS = 9
const FULL = Math.PI * 2

/**
 * ルーレットのアニメーション。止まるマス（place がいちばん大きい人）は決まっていて、そこで止まるように回す。
 * 引数は startRace と同じ。onTick：{ talk, last（いま針が指している人の名前） }
 */
export function startRoulette(canvas, { people, seed, onTick, onEnd }) {
  const random = seededRandom(seed)
  const count = people.length
  const angle = FULL / count
  const loser = people.findIndex((p) => p.place === count)
  const radius = Math.min(168, canvas.clientWidth / 2 - 34)
  const height = radius * 2 + 84
  const [c, width] = fitCanvas(canvas, height)

  const from = random() * FULL
  // 針は真上（-90度）。マスの端ぎりぎりには止めない
  const to = -Math.PI / 2 - (loser + 0.12 + random() * 0.76) * angle + FULL * TURNS

  let frame = 0
  let start = 0
  let pointed = -1
  let changedAt = 0

  function comment(u) {
    if (u === 0) return 'だれのおごりになる？'
    if (u < 0.3) return '回っています！'
    if (u < 0.55) return 'だんだんゆっくりに…'
    if (u < 1) return `${people[pointed].name}か…？`
    return `${people[loser].name}に決まり！`
  }

  function draw(now) {
    if (!start) start = now
    const seconds = (now - start) / 1000
    const u = Math.max(0, Math.min(1, (seconds - WAIT_SECONDS) / SPIN_SECONDS))
    const rotation = from + (to - from) * (1 - (1 - u) ** 3.4)
    const under = (((-Math.PI / 2 - rotation) % FULL) + FULL) % FULL // 針の下に来ている角度
    const next = Math.floor(under / angle) % count
    if (next !== pointed) {
      pointed = next
      changedAt = now
    }
    drawRays(c, { width, height })
    drawWheel(c, { x: width / 2, y: height / 2 + 10, radius, people, rotation })
    const tilt = u > 0 && u < 1 ? -0.35 * Math.max(0, 1 - (now - changedAt) / 110) : 0 // マスが変わるたびに針がはねる
    drawPointer(c, { x: width / 2, y: height / 2 - radius - 6, scale: 1.25, tilt })
    onTick({ talk: comment(u), selfPlace: null, last: people[pointed].name })

    if (seconds > WAIT_SECONDS + SPIN_SECONDS + 0.9) onEnd()
    else frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}
