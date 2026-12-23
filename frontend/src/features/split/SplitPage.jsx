import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import HelpMark from '../../components/HelpMark.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import { addExpense, deleteExpense, fetchSplit, MAX_EXPENSE_AMOUNT } from './splitApi.js'
import './split.css'

const nameOf = (person) => person.displayName + (person.self ? '（自分）' : '')

// 支払いの入力欄（用途・金額・立て替えた人・割る人）
function ExpenseForm({ members, busy, onSubmit }) {
  const self = members.find((m) => m.self)
  const everyone = members.map((m) => m.userCode)
  const [purpose, setPurpose] = useState('')
  const [amount, setAmount] = useState('')
  const [payer, setPayer] = useState(self?.userCode ?? everyone[0])
  const [participants, setParticipants] = useState(everyone)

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
    if (ok) {
      setPurpose('')
      setAmount('')
      setPayer(self?.userCode ?? everyone[0])
      setParticipants(everyone)
    }
  }

  return (
    <form className="split-card split-form" onSubmit={handleSubmit} aria-label="支払いを追加">
      <h2>支払いを追加</h2>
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
        <select className="amount-select split-form__select" value={payer} disabled={busy} onChange={(e) => setPayer(e.target.value)}>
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

      <button className="button" disabled={!canSubmit}>
        追加する
      </button>
    </form>
  )
}

// 割り勘の画面（支払いの入力と、割り勘の計算結果）
export default function SplitPage() {
  const { id } = useParams()
  const [split, setSplit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => fetchSplit(id).then(setSplit), [id])

  useEffect(() => {
    load().catch((e) => setError(e.message))
  }, [load])

  async function run(action) {
    setBusy(true)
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
    }
  }

  function handleDelete(expense) {
    if (!window.confirm(`「${expense.purpose}」（${formatYen(expense.amount)}）を消しますか？`)) return
    run(() => deleteExpense(id, expense.id))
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
          <p className="muted">読み込み中…</p>
        )}
      </section>
    )
  }

  return (
    <section className="page split-page">
      <PageHeader title={split.title} backTo={`/payment/groups/${split.groupId}/splits`} backLabel="割り勘の一覧に戻る" />

      <div className="split-card split-total">
        <span className="muted">{split.groupName} ・ 合計</span>
        <span className="split-total__amount">{formatYen(split.total)}</span>
      </div>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <ExpenseForm members={split.members} busy={busy} onSubmit={(expense) => run(() => addExpense(id, expense))} />

      <h2 className="split-heading">支払い（{split.expenses.length}件）</h2>
      {split.expenses.length === 0 ? (
        <p className="muted">まだ支払いはありません</p>
      ) : (
        <ul className="split-card split-expenses">
          {split.expenses.map((e) => (
            <li key={e.id}>
              <div className="split-expenses__main">
                <span className="split-expenses__purpose">{e.purpose}</span>
                <span className="split-expenses__amount">{formatYen(e.amount)}</span>
              </div>
              <div className="split-expenses__sub">
                <span>
                  {nameOf(e.payer)}が立て替え ・ {e.participants.length}人で割る
                </span>
                <button type="button" className="split-expenses__delete" disabled={busy} onClick={() => handleDelete(e)}>
                  消す
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="split-heading">
        計算結果
        <HelpMark topic="割り勘の計算">
          <ul>
            <li>1つの支払いを、割る人で同じ額ずつ分けます</li>
            <li>1円未満の端数は、立て替えた人が負担します</li>
            <li>精算は、やり取りの回数ができるだけ少なくなるように組み合わせます</li>
          </ul>
        </HelpMark>
      </h2>
      <ul className="split-card split-shares">
        {split.shares.map((s) => (
          <li key={s.person.userCode}>
            <span className="split-shares__name">{nameOf(s.person)}</span>
            <span
              className={
                'split-shares__balance' + (s.balance > 0 ? ' is-receive' : s.balance < 0 ? ' is-pay' : '')
              }
            >
              {s.balance > 0 ? `${formatYen(s.balance)} 受け取る` : s.balance < 0 ? `${formatYen(-s.balance)} 払う` : formatYen(0)}
            </span>
          </li>
        ))}
      </ul>

      <h2 className="split-heading">精算</h2>
      {split.settlements.length === 0 ? (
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
    </section>
  )
}
