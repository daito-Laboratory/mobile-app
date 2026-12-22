// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { chargeBalance, fetchBalance, MAX_CHARGE_AMOUNT } from './balanceApi.js'
import { formatYen } from '../../utils/format.js'
import { returnPath } from '../../utils/returnTo.js'
import './balance.css'

const PRESETS = [1000, 3000, 5000, 10000]

// チャージ画面（仮想残高を追加する）
export default function ChargePage() {
  const { state } = useLocation() // 請求リンクから来たときは returnTo が入っている
  const [balance, setBalance] = useState(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [charged, setCharged] = useState(null) // 完了時: チャージした金額

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => setError(e.message))
  }, [])

  const value = Number(amount)
  const inputError =
    amount === ''
      ? ''
      : !Number.isInteger(value) || value < 1
        ? '1円以上の整数で入力してください'
        : value > MAX_CHARGE_AMOUNT
          ? `1回のチャージは${formatYen(MAX_CHARGE_AMOUNT)}までです`
          : ''

  async function handleSubmit(e) {
    e.preventDefault()
    if (amount === '' || inputError || sending) return
    setSending(true) // 二重送信防止
    setError('')
    try {
      const data = await chargeBalance(value)
      setBalance(data.balance)
      setCharged(value)
      setAmount('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  if (charged !== null) {
    return (
      <section className="page">
        <h1>チャージ完了</h1>
        <p className="charge-done">{formatYen(charged)} をチャージしました</p>
        <p>現在の残高：{formatYen(balance)}</p>
        <Link className="button" to={returnPath(state)}>
          {state?.returnTo ? '請求に戻って支払う' : 'ホームへ戻る'}
        </Link>
      </section>
    )
  }

  return (
    <section className="page">
      <h1>チャージ</h1>
      <p className="muted">現在の残高：{balance === null ? '…' : formatYen(balance)}</p>

      <form className="charge-form" onSubmit={handleSubmit}>
        <div className="presets">
          {PRESETS.map((p) => (
            <button key={p} type="button" className="preset" onClick={() => setAmount(String(p))}>
              {formatYen(p)}
            </button>
          ))}
        </div>

        <label className="field">
          金額（円）
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={MAX_CHARGE_AMOUNT}
            placeholder="例：1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        {inputError && <p className="error">{inputError}</p>}
        {error && <p className="error">{error}</p>}

        <button className="button" type="submit" disabled={amount === '' || !!inputError || sending}>
          {sending ? 'チャージ中…' : 'チャージする'}
        </button>
      </form>
      <Link to={returnPath(state)}>キャンセル</Link>
    </section>
  )
}
