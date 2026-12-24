import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import HelpMark from '../../components/HelpMark.jsx'
import { Skeleton, SkeletonList } from '../../components/Loading.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import {
  addExpense,
  confirmSplit,
  deleteExpense,
  deleteSplit,
  fetchSplit,
  MAX_EXPENSE_AMOUNT,
  updateExpense,
} from './splitApi.js'
import SplitGame from './game/SplitGame.jsx'
import './split.css'

const nameOf = (person) => person.displayName

// 支払いの入力欄（用途・金額・立て替えた人・割る人）。editing を渡すと、その支払いを直す欄になる。saving は送っている途中か
function ExpenseForm({ members, editing, busy, saving, onSubmit, onCancel, formRef }) {
  const self = members.find((m) => m.self)
  const everyone = members.map((m) => m.userCode)
  const isMember = (code) => everyone.includes(code)
  // 直すときは、入力済みの値から始める（退会した人は選べないので外す）
  const [purpose, setPurpose] = useState(editing?.purpose ?? '')
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [payer, setPayer] = useState(
    editing && isMember(editing.payer.userCode) ? editing.payer.userCode : (self?.userCode ?? everyone[0]),
  )
  const [participants, setParticipants] = useState(
    editing ? everyone.filter((c) => editing.participants.some((p) => p.userCode === c)) : everyone,
  )

  const value = Number(amount)
  const amountError =
    amount === ''
      ? ''
      : !Number.isInteger(value) || value < 1
        ? '1円以上の整数で入力してください'
        : value > MAX_EXPENSE_AMOUNT
          ? `1つの支払いは${formatYen(MAX_EXPENSE_AMOUNT)}までです`
          : ''
  const canSubmit = purpose.trim() !== '' && amount !== '' && !amountError && participants.length > 0 && !busy

  function toggle(code) {
    setParticipants((list) =>
      list.includes(code) ? list.filter((c) => c !== code) : everyone.filter((c) => c === code || list.includes(c)),
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    const ok = await onSubmit({
      purpose: purpose.trim(),
      amount: value,
      payerUserCode: payer,
      participantUserCodes: participants,
    })
    if (ok && !editing) {
      setPurpose('')
      setAmount('')
      setPayer(self?.userCode ?? everyone[0])
      setParticipants(everyone)
    }
  }

  const title = editing ? '支払いを編集' : '支払いを追加'
  return (
    <form
      ref={formRef}
      className={'split-card split-form' + (editing ? ' is-editing' : '')}
      onSubmit={handleSubmit}
      aria-label={title}
    >
      <h2>{title}</h2>
      <div className="split-form__row">
        <label className="field">
          用途
          <input
            maxLength={20}
            placeholder="例：夕食"
            value={purpose}
            disabled={busy}
            onChange={(e) => setPurpose(e.target.value)}
          />
        </label>
        <label className="field">
          金額（円）
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={MAX_EXPENSE_AMOUNT}
            placeholder="例：6000"
            value={amount}
            disabled={busy}
            aria-invalid={amountError ? 'true' : undefined}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
      </div>
      {amountError && <p className="error">{amountError}</p>}

      <label className="field">
        立て替えた人
        <select
          className="amount-select split-form__select"
          value={payer}
          disabled={busy}
          onChange={(e) => setPayer(e.target.value)}
        >
          {members.map((m) => (
            <option key={m.userCode} value={m.userCode}>
              {nameOf(m)}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="split-form__people" disabled={busy}>
        <legend>割る人（{participants.length}人）</legend>
        {members.map((m) => (
          <label key={m.userCode} className={'split-chip' + (participants.includes(m.userCode) ? ' is-selected' : '')}>
            <input type="checkbox" checked={participants.includes(m.userCode)} onChange={() => toggle(m.userCode)} />
            {nameOf(m)}
          </label>
        ))}
      </fieldset>
      {participants.length === 0 && <p className="error">割る人を1人以上選んでください</p>}

      <div className={'split-form__actions' + (editing ? ' is-editing' : '')}>
        {editing && (
          <button type="button" className="button button-outline" disabled={busy} onClick={onCancel}>
            やめる
          </button>
        )}
        <button className="button" disabled={!canSubmit}>
          {saving ? (editing ? '保存中…' : '追加中…') : editing ? '保存する' : '追加する'}
        </button>
      </div>
    </form>
  )
}

// 割り勘の画面（支払いの入力・編集と、精算）
export default function SplitPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [split, setSplit] = useState(null)
  const [editing, setEditing] = useState(null) // 直している支払い（なければ null）
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState('') // 押したボタン（save・confirm・delete・delete-<支払いの番号>）。文字を「〜中…」に変える
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(null) // 勝負の画面を開いている支払い（なければ null）
  const formRef = useRef(null)

  const load = useCallback(() => fetchSplit(id).then(setSplit), [id])

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [load])

  async function run(action, kind) {
    setBusy(true)
    setPending(kind)
    setError('')
    try {
      await action()
      await load()
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setBusy(false)
      setPending('')
    }
  }

  async function handleSubmit(expense) {
    if (!editing) return run(() => addExpense(id, expense), 'save')
    const ok = await run(() => updateExpense(id, editing.id, expense), 'save')
    if (ok) setEditing(null)
    return ok
  }

  function startEdit(expense) {
    setEditing(expense)
    setError('')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // 勝負の画面を閉じたら、結果が入った精算を読み直す
  function closeGame() {
    setPlaying(null)
    load().catch((e) => setError(e.message))
  }

  // 勝負できる支払い：まだ勝負していなくて、割る人が2人以上いて、自分も入っている
  const canPlay = (expense) =>
    !split.confirmed && !expense.game && expense.participants.length > 1 && expense.participants.some((p) => p.self)

  function handleConfirm() {
    const lines = split.settlements.map((s) => `${nameOf(s.from)} → ${nameOf(s.to)} ${formatYen(s.amount)}`)
    const message = ['精算どおりに請求を送ります。確定すると、支払いは直せません。', ...lines].join('\n')
    if (!window.confirm(message)) return
    setEditing(null)
    run(() => confirmSplit(id), 'confirm')
  }

  function handleDelete(expense) {
    if (!window.confirm(`「${expense.purpose}」（${formatYen(expense.amount)}）を消しますか？`)) return
    run(async () => {
      await deleteExpense(id, expense.id)
      if (editing?.id === expense.id) setEditing(null)
    }, `delete-${expense.id}`)
  }

  // イベントごと消す。消したあとは開けないので、一覧に戻る
  async function handleDeleteSplit() {
    const message = [`「${split.title}」を削除しますか？`]
    if (split.requests.length > 0) message.push('送った請求も取り消されます。')
    message.push('削除すると、元に戻せません。')
    if (!window.confirm(message.join('\n'))) return
    setBusy(true)
    setPending('delete')
    setError('')
    try {
      await deleteSplit(id)
      navigate(`/payment/groups/${split.groupId}/splits`, { replace: true })
    } catch (e) {
      setBusy(false)
      setPending('')
      // だれかが先に払ったときなどは、今の状態を出し直す
      await load().catch(() => {})
      setError(e.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  if (!split) {
    return (
      <section className="page split-page">
        <PageHeader title="割り勘" backTo="/payment/groups" backLabel="グループに戻る" />
        {error ? (
          <p role="alert" className="error">
            {error}
          </p>
        ) : (
          <>
            <div className="split-card split-total">
              <Skeleton width="8em" />
              <span className="split-total__amount">
                <Skeleton width="5em" />
              </span>
            </div>
            <h2 className="split-heading">支払い</h2>
            <SkeletonList />
          </>
        )}
      </section>
    )
  }

  return (
    <section className="page split-page">
      <PageHeader title={split.title} backTo={`/payment/groups/${split.groupId}/splits`} backLabel="割り勘の一覧に戻る" />

      <div className="split-card split-total">
        <span className="muted">
          {split.groupName} ・ 合計
          {split.confirmed && <span className="split-badge">確定済み</span>}
        </span>
        <span className="split-total__amount">{formatYen(split.total)}</span>
      </div>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {!split.confirmed && (
        <ExpenseForm
          key={editing?.id ?? 'new'}
          members={split.members}
          editing={editing}
          busy={busy}
          saving={pending === 'save'}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(null)}
          formRef={formRef}
        />
      )}

      <h2 className="split-heading">支払い（{split.expenses.length}件）</h2>
      {split.expenses.length === 0 ? (
        <p className="muted">まだ支払いはありません</p>
      ) : (
        <ul className="split-card split-expenses">
          {split.expenses.map((e) => (
            <li key={e.id} className={editing?.id === e.id ? 'is-editing' : undefined}>
              <div className="split-expenses__main">
                <span className="split-expenses__purpose">{e.purpose}</span>
                <span className="split-expenses__amount">{formatYen(e.amount)}</span>
              </div>
              <p className="split-expenses__payer">{nameOf(e.payer)}が立て替え</p>
              {e.game ? (
                <p className="split-expenses__decided">勝負で決定：{nameOf(e.game.loser)}のおごり</p>
              ) : (
                <ul className="split-expenses__people" aria-label="割る人">
                  {e.participants.map((p) => (
                    <li key={p.userCode}>{nameOf(p)}</li>
                  ))}
                </ul>
              )}
              <div className="split-expenses__actions">
                {(canPlay(e) || e.game) && (
                  <button
                    type="button"
                    className="split-expenses__button is-game"
                    disabled={busy || editing?.id === e.id}
                    onClick={() => setPlaying(e)}
                  >
                    {e.game ? '勝負を見る' : '勝負する'}
                  </button>
                )}
                {!split.confirmed && !e.game && (
                  <button type="button" className="split-expenses__button" disabled={busy} onClick={() => startEdit(e)}>
                    編集
                  </button>
                )}
                {!split.confirmed && (
                  <button
                    type="button"
                    className="split-expenses__button is-danger"
                    disabled={busy}
                    onClick={() => handleDelete(e)}
                  >
                    {pending === `delete-${e.id}` ? '消去中…' : '消す'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="split-heading">
        {split.confirmed ? '請求' : '精算'}
        <HelpMark topic="精算">
          <ul>
            <li>1つの支払いを、割る人で同じ額ずつ分けます</li>
            <li>1円未満の端数は、立て替えた人が負担します</li>
            <li>やり取りの回数ができるだけ少なくなるように組み合わせます</li>
            <li>確定すると、受け取る人から払う人へ請求が届きます。100,000円を超える分は分けて請求します</li>
          </ul>
        </HelpMark>
      </h2>
      {split.confirmed ? (
        split.requests.length === 0 ? (
          <p className="muted">請求はありません</p>
        ) : (
          <ul className="split-card split-settlements">
            {split.requests.map((r, i) => (
              <li key={i} className={r.from.self || r.to.self ? 'is-self' : undefined}>
                <span>
                  {nameOf(r.from)} → {nameOf(r.to)}
                </span>
                <span className="split-settlements__right">
                  <span className="split-settlements__amount">{formatYen(r.amount)}</span>
                  <span className={'split-status' + (r.paid ? ' is-paid' : '')}>{r.paid ? '支払い済み' : '未払い'}</span>
                </span>
              </li>
            ))}
          </ul>
        )
      ) : split.settlements.length === 0 ? (
        <p className="muted">精算はありません</p>
      ) : (
        <ul className="split-card split-settlements">
          {split.settlements.map((s, i) => (
            <li key={i} className={s.from.self || s.to.self ? 'is-self' : undefined}>
              <span>
                {nameOf(s.from)} → {nameOf(s.to)}
              </span>
              <span className="split-settlements__amount">{formatYen(s.amount)}</span>
            </li>
          ))}
        </ul>
      )}

      {!split.confirmed && (
        <button
          type="button"
          className="button"
          disabled={busy || split.expenses.length === 0}
          onClick={handleConfirm}
        >
          {pending === 'confirm' ? '請求中…' : '確定して請求する'}
        </button>
      )}

      {/* 請求が1件でも払われたら消せない */}
      {!split.requests.some((r) => r.paid) && (
        <button type="button" className="split-delete" disabled={busy} onClick={handleDeleteSplit}>
          {pending === 'delete' ? '削除中…' : 'イベントを削除'}
        </button>
      )}

      {playing && <SplitGame splitId={id} expense={playing} onClose={closeGame} />}
    </section>
  )
}
