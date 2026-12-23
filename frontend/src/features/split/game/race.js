import {
  drawBubble, drawCountdown, drawCourse, drawDash, drawDistance, drawGoal, drawHorse, drawNameTag, drawStart, drawSweat,
  fitCanvas, seededRandom,
} from './draw.js'

const SECONDS = 14 // 1位がゴールするまでの時間（この時間を1とする）
const COUNTDOWN = 3 // スタートの前の「3・2・1」（秒）
const SKY = 84 // 空とスタンドの高さ
const STEPS = 500 // 走りの表の細かさ
const COURSE_METERS = 1200

// ハプニング。speed はふだんの速さを1としたときの速さ（マイナスは逆走）、length は長さ
const EVENTS = {
  BACK: { speed: -0.55, length: 0.1, bubble: 'あれ？', talk: (name) => `${name}、まさかの逆走！！` },
  STOP: { speed: 0, length: 0.11, bubble: 'もぐもぐ', talk: (name) => `${name}、急に草を食べはじめた！` },
  TIRED: { speed: 0.25, length: 0.11, bubble: 'ゼェゼェ…', talk: (name) => `${name}、急に失速！` },
  DASH: { speed: 2.1, length: 0.1, bubble: 'うおおお！', talk: (name) => `${name}、猛ダッシュ！！` },
}

/**
 * レースの筋書きを作る。順位（place）は決まっているので、そのとおりにゴールする中で、できるだけ逆転が起きるようにする。
 * 返り値は馬ごとの { goalTime, events, at(time) }。at は進んだ割合（0がスタート、1がゴール）
 */
export function planRace(people, seed) {
  const random = seededRandom(seed)
  const between = (min, max) => min + (max - min) * random()
  const pick = (list) => list[Math.floor(random() * list.length)]
  const count = people.length
  const byPlace = people.map((_, lane) => lane).sort((a, b) => people[a].place - people[b].place)
  const loser = byPlace[count - 1]

  // ゴールする時刻。人数が多くても、間があきすぎないようにする。最後の2頭は僅差
  const goalTime = []
  const gap = Math.min(0.03, 0.1 / Math.max(1, count - 1))
  byPlace.forEach((lane, i) => {
    goalTime[lane] = i === 0 ? 1 : goalTime[byPlace[i - 1]] + (i === count - 1 ? 0.012 : gap)
  })

  const happen = (kind, start) => ({ kind, start, end: start + EVENTS[kind].length })
  // 途中のハプニング（1頭に1つ）
  const events = people.map(() => [happen(pick(['BACK', 'STOP', 'TIRED', 'DASH']), between(0.18, 0.55))])
  // 筋書きは3種類。終盤の順位を見ても、だれが負けるか読めないように混ぜる
  const story = random()
  if (story < 0.3) {
    // 先頭を走っていた馬が、ゴール前でまさかのビリになる
    events[loser] = [happen('DASH', between(0.4, 0.55)), happen(pick(['BACK', 'STOP']), between(0.74, 0.78))]
  } else if (story < 0.6) {
    // ビリだった馬が、ゴール前で追い抜く（ビリから2番目か、1位の馬）
    const hero = pick([byPlace[0], byPlace[count - 2]])
    events[hero] = [happen(pick(['BACK', 'STOP']), between(0.3, 0.45)), happen('DASH', between(0.76, 0.8))]
    events[loser] = [events[loser][0], happen('TIRED', between(0.76, 0.8))]
  } else {
    // ビリの馬が最後に猛ダッシュするが、あと少し届かない
    events[loser] = [happen(pick(['BACK', 'STOP']), between(0.5, 0.62)), happen('DASH', between(0.78, 0.82))]
  }

  return people.map((_, lane) => {
    // 速さを細かい時間ごとに足していき、goalTime でちょうど1になるようにそろえる
    const waves = [between(-0.12, 0.12), between(-0.12, 0.12), between(-0.1, 0.1)]
    const table = [0]
    for (let i = 0; i < STEPS; i++) {
      const time = ((i + 0.5) / STEPS) * goalTime[lane]
      let speed = 1 + waves.reduce((sum, size, k) => sum + size * Math.sin(Math.PI * 2 * (k + 1) * time), 0)
      for (const { kind, start, end } of events[lane]) {
        // はじめと終わりは、少しずつ速さを変える
        const weight = Math.max(0, Math.min(1, (time - start) / 0.02, (end - time) / 0.02))
        speed += (EVENTS[kind].speed - speed) * weight
      }
      table.push(table[i] + speed)
    }
    const total = table[STEPS]
    return {
      goalTime: goalTime[lane],
      events: events[lane],
      at(time) {
        const position = (time / goalTime[lane]) * STEPS
        if (position >= STEPS) return 1 + (time - goalTime[lane]) // ゴールのあとも、そのまま走りぬける
        const i = Math.floor(position)
        return (table[i] + (table[i + 1] - table[i]) * (position - i)) / total
      },
    }
  })
}

/**
 * 競馬のアニメーション。
 * people：馬の番号の順の { name, self, place }。seed：同じ数なら同じレースになる
 * onTick：{ talk（実況）, selfPlace, last（いまビリの人の名前） }。スタート前は順位が null、名前が空、onEnd：最後の馬がゴールしたとき
 * 返り値を呼ぶと止まる
 */
export function startRace(canvas, { people, seed, onTick, onEnd }) {
  const horses = planRace(people, seed)
  const count = people.length
  const selfLane = people.findIndex((p) => p.self)
  const finish = horses.map((h) => h.goalTime).sort((a, b) => a - b)
  const [rivalGoal, lastGoal] = finish.slice(-2) // ビリから2番目と、ビリのゴールの時刻

  const laneHeight = Math.max(46, Math.min(74, 330 / count))
  const height = SKY + 14 + count * laneHeight + 16
  const [c, width] = fitCanvas(canvas, height)
  const scale = Math.min(1, laneHeight / 66)
  const distance = width * 4.5
  const nose = 40 * scale // 馬の真ん中から鼻先まで

  let frame = 0
  let time = 0
  let wait = COUNTDOWN
  let previous = 0
  let camera = -width * 0.42
  let talk = ''
  let nextTalk = 0
  const phases = people.map((_, lane) => lane * 1.7)
  const told = new Set() // もう実況したハプニング

  function comment(rank, now) {
    const name = (lane) => people[lane].name
    for (const [lane, horse] of horses.entries()) {
      for (const event of horse.events) {
        if (wait > 0 || told.has(event) || time < event.start + 0.01) continue
        told.add(event)
        nextTalk = now + 1500
        return EVENTS[event.kind].talk(name(lane))
      }
    }
    if (now < nextTalk) return talk
    nextTalk = now + 1200
    const first = name(rank[0])
    const last = name(rank[count - 1])
    if (wait > 0) return '各馬、ゲートに入りました'
    if (time < 0.1) return 'いっせいにスタート！'
    if (time < 0.6) return `先頭は${first}！ うしろは${last}`
    if (time < 0.93) return `さあ最後の直線、先頭は${first}！`
    return `ビリ争いは${name(rank[count - 2])}と${last}！`
  }

  function draw(now) {
    const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0
    previous = now
    if (wait > 0) wait -= dt
    else {
      const photoFinish = time > rivalGoal - 0.03 && time < lastGoal // 最後の2頭のゴールはスローにする
      time += (dt / SECONDS) * (photoFinish ? 0.3 : 1)
    }

    const at = horses.map((h) => h.at(time))
    const rank = people.map((_, lane) => lane).sort((a, b) =>
      time >= horses[a].goalTime || time >= horses[b].goalTime ? horses[a].goalTime - horses[b].goalTime : at[b] - at[a])

    // カメラは先頭とビリの真ん中を追い、ゴールで止まる
    const running = at.map((v) => Math.min(v, 1))
    const middle = (Math.max(...running) + Math.min(...running)) / 2
    const target = Math.min(middle * distance - width * 0.42, distance - width * 0.5)
    camera += (target - camera) * Math.min(1, dt * 6)

    drawCourse(c, { width, height, sky: SKY, camera: camera + 9000, lanes: count, laneHeight, selfLane })
    const startX = nose + 6 - camera
    if (startX > -60) drawStart(c, { x: startX, sky: SKY, height, lanes: count, laneHeight, open: wait <= 0 })
    const goalX = distance + nose - camera // 鼻先が着いたらゴール
    if (goalX < width + 40) drawGoal(c, { x: goalX, sky: SKY, height })

    people.forEach((person, lane) => {
      const x = at[lane] * distance - camera
      const y = SKY + 14 + (lane + 1) * laneHeight - 5
      const speed = wait > 0 ? 0 : (horses[lane].at(time + 0.002) - at[lane]) / 0.002
      const event = wait > 0 ? null : horses[lane].events.find((e) => time >= e.start && time < e.end)
      phases[lane] += Math.min(2, Math.abs(speed)) * dt * 15
      if (event?.kind === 'DASH') drawDash(c, { x, y, scale, time: time * SECONDS })
      const graze = event?.kind === 'STOP' ? Math.min(1, (time - event.start) / 0.02, (event.end - time) / 0.02) : 0
      drawHorse(c, { x, y, scale, phase: phases[lane], lane, back: speed < -0.05, graze, still: Math.abs(speed) < 0.05 })
      if (event?.kind === 'TIRED') drawSweat(c, { x, y, scale, time: time * SECONDS })
      drawNameTag(c, { x: x - 74 * scale, y: y - 22 * scale, name: person.name, self: person.self, lane, width })
      if (event) drawBubble(c, { x: x + 84 * scale, y: y - 46 * scale, text: EVENTS[event.kind].bubble, width })
    })

    const left = Math.max(0, Math.round((1 - Math.max(...at)) * COURSE_METERS / 10) * 10)
    drawDistance(c, { text: left > 0 ? `先頭 あと${left}m` : '先頭がゴール！', width })
    const middleY = SKY + (height - SKY) / 2
    if (wait > 0) {
      drawCountdown(c, { text: String(Math.ceil(wait)), width, y: middleY, pulse: Math.max(0, (wait % 1) * 2 - 1) })
    } else if (time * SECONDS < 0.9) drawCountdown(c, { text: 'スタート！', width, y: middleY, pulse: 0 })

    talk = comment(rank, now)
    const started = wait <= 0
    onTick({
      talk,
      selfPlace: started && selfLane >= 0 ? rank.indexOf(selfLane) + 1 : null,
      last: started ? people[rank[count - 1]].name : '',
    })

    if (time > lastGoal + 0.03) onEnd()
    else frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}
