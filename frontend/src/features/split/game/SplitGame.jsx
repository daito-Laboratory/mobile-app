import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatYen } from '../../../utils/format.js'
import { playGame } from '../splitApi.js'
import { drawCourse, drawHorse, drawPointer, drawRays, drawWheel, fitCanvas, playerColor } from './draw.js'
import { startRace } from './race.js'
import { startRoulette } from './roulette.js'
import './SplitGame.css'

const KINDS = [
  { kind: 'RACE', label: '競馬', rule: 'ビリの人がおごり' },
  { kind: 'ROULETTE', label: 'ルーレット', rule: '当たった人がおごり' },
]

// 選ぶボタンの絵（動かない）
function Preview({ kind, count }) {
  const ref = useRef(null)
  useEffect(() => {
    const height = 128
    const [c, width] = fitCanvas(ref.current, height)
    if (kind === 'RACE') {
      drawCourse(c, { width, height, sky: 50, camera: 40, lanes: 2, laneHeight: 32, selfLane: -1 })
      drawHorse(c, { x: width * 0.36, y: 92, scale: 0.85, phase: 2.2, lane: 0 })
      drawHorse(c, { x: width * 0.62, y: 116, scale: 0.85, phase: 0.6, lane: 1 })
    } else {
      drawRays(c, { width, height })
      const people = Array.from({ length: count }, () => ({}))
      drawWheel(c, { x: width / 2, y: 71, radius: 40, people, rotation: -0.4, names: false })
      drawPointer(c, { x: width / 2, y: 20, scale: 0.7 })
    }
  }, [kind, count])
  return <canvas ref={ref} aria-hidden="true" />
}

// 参加する人の1行（馬の番号と同じ色の札・名前・「あなた」）
function PlayerRow({ person, lane, children }) {
  return (
    <li className={person.self ? 'is-self' : undefined}>
      <span className="game-number" style={{ background: playerColor(lane) }}>{lane + 1}</span>
      <span className="game-name">{person.displayName}</span>
      {person.self && <span className="game-you">あなた</span>}
      {children}
    </li>
  )
}

// アニメーション（終わるか「結果までとばす」で onEnd）
function Stage({ game, seed, onEnd }) {
  const canvasRef = useRef(null)
  const [tick, setTick] = useState({ talk: '', selfPlace: null, last: '' })
  const isRace = game.kind === 'RACE'
  const count = game.players.length

  useEffect(() => {
    const people = game.players.map(({ person, place }) => ({ name: person.displayName, self: person.self, place }))
    const start = game.kind === 'RACE' ? startRace : startRoulette
    return start(canvasRef.current, {
      people,
      seed,
      onEnd,
      // 毎コマ呼ばれるので、文字が変わったときだけ描き直す
      onTick: (next) => setTick((old) =>
        old.talk === next.talk && old.selfPlace === next.selfPlace && old.last === next.last ? old : next),
    })
  }, [game, seed, onEnd])

  const joined = game.players.some(({ person }) => person.self)
  return (
    <>
      <p className="game-talk" aria-live="polite">{tick.talk}</p>
      <canvas ref={canvasRef} className="game-stage" role="img" aria-label={isRace ? '競馬のレース' : 'ルーレット'} />
      <div className="game-status">
        <p className="is-self">
          {isRace ? 'あなたの順位' : 'あなたが当たる確率'}
          <strong>{!joined ? '観戦中' : !isRace ? `${count}人に1人` : tick.selfPlace ? `${tick.selfPlace}位 / ${count}人` : '—'}</strong>
        </p>
        <p>
          {isRace ? 'いまビリ' : 'いま指している人'}
          <strong>{tick.last || '—'}</strong>
        </p>
      </div>
      <button type="button" className="game-skip" onClick={onEnd}>結果までとばす</button>
    </>
  )
}

function Result({ expense, game, onClose, onReplay }) {
  const { loser, players } = game
  const joined = players.some(({ person }) => person.self)
  const isPayer = loser.userCode === expense.payer.userCode
  const ranking = players.map((player, lane) => ({ ...player, lane })).sort((a, b) => a.place - b.place)
  return (
    <div className="game-body">
      <div className={'game-result' + (loser.self ? ' is-lose' : '')} role="status">
        <p>{loser.self ? 'あなたの負け…' : joined ? 'あなたはセーフ！' : '結果が出ました'}</p>
        <strong>{loser.displayName}のおごり</strong>
        <p>{expense.purpose} {formatYen(expense.amount)}</p>
      </div>
      <p className="game-note">
        {isPayer
          ? `${loser.displayName}が立て替えているので、ほかの人は払いません。`
          : `${loser.displayName}が、立て替えた${expense.payer.displayName}に${formatYen(expense.amount)}を払います。ほかの人は払いません。`}
      </p>
      {game.kind === 'RACE' && (
        <ul className="game-players" aria-label="順位">
          {ranking.map(({ person, place, lane }) => (
            <PlayerRow key={person.userCode} person={person} lane={lane}>
              <span className="game-place">{place === players.length ? 'ビリ' : `${place}着`}</span>
            </PlayerRow>
          ))}
        </ul>
      )}
      <button type="button" className="button" onClick={onClose}>割り勘に戻る</button>
      <button type="button" className="button button-outline" onClick={onReplay}>もう一度見る</button>
    </div>
  )
}

// 支払いの「勝負」（docs/split.md の「勝負」）。競馬かルーレットを選ぶ → 動きを見る → 結果
// おごる人はサーバーが決める。ここは、決まった結果のとおりに動かして見せるだけ
// expense.game があれば（もう勝負が終わっていれば）、同じ勝負をもう一度見せる
export default function SplitGame({ splitId, expense, onClose }) {
  const dialogRef = useRef(null)
  const [game, setGame] = useState(expense.game)
  // 動きを減らす設定の人には、動かさずに結果を出す
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [step, setStep] = useState(expense.game ? (calm ? 'result' : 'play') : 'pick')
  const [starting, setStarting] = useState('') // 押したほう（RACE・ROULETTE）
  const [error, setError] = useState('')
  const [showResult] = useState(() => () => setStep('result')) // Stage をやり直させないよう、同じ関数を渡し続ける

  // 中の canvas は表示の幅を測って描くので、それより先（useLayoutEffect）に開いておく
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    dialogRef.current.scrollTop = 0
  }, [step])

  async function start(kind) {
    setStarting(kind)
    setError('')
    try {
      setGame(await playGame(splitId, expense, kind))
      setStep(calm ? 'result' : 'play')
    } catch (e) {
      setError(e.message)
    } finally {
      setStarting('')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="split-game"
      aria-labelledby="split-game-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!starting) onClose()
      }}
    >
      <header className="game-header">
        <h2 id="split-game-title">{expense.purpose} {formatYen(expense.amount)}</h2>
        <button type="button" className="game-close" aria-label="閉じる" disabled={starting !== ''} onClick={onClose}>×</button>
      </header>

      {step === 'pick' && (
        <div className="game-body">
          <p className="game-note">負けた1人が全額おごりです。勝負は1回だけで、始めると取り消せません。</p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="game-kinds">
            {KINDS.map(({ kind, label, rule }) => (
              <button key={kind} type="button" disabled={starting !== ''} onClick={() => start(kind)}>
                <Preview kind={kind} count={expense.participants.length} />
                <strong>{starting === kind ? '準備中…' : `${label}で勝負`}</strong>
                <span>{rule}</span>
              </button>
            ))}
          </div>
          <h3>参加する人（{expense.participants.length}人）</h3>
          <ul className="game-players">
            {expense.participants.map((person, lane) => <PlayerRow key={person.userCode} person={person} lane={lane} />)}
          </ul>
        </div>
      )}
      {step === 'play' && <Stage game={game} seed={expense.id} onEnd={showResult} />}
      {step === 'result' && (
        <Result expense={expense} game={game} onClose={onClose} onReplay={() => setStep(calm ? 'result' : 'play')} />
      )}
    </dialog>
  )
}
