// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Skeleton } from '../../components/Loading.jsx'
import { chargeBalance, fetchBalance, MAX_CHARGE_AMOUNT } from './balanceApi.js'
import { formatYen } from '../../utils/format.js'
import './balance.css'
import Complete from '../../components/Complete.jsx'
import PageHeader from '../../components/PageHeader.jsx'

const PRESETS = [1000, 3000, 5000, 10000]

// チャージ画面（仮想残高を追加する）
export default function ChargePage() {
  const [balance, setBalance] = useState(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [charged, setCharged] = useState(null) // 完了時: { amount, balance }（チャージした金額と、その後の残高）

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
      setCharged({ amount: value, balance: data.balance })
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
        <PageHeader title="チャージ完了" />
        <Complete
          amount={formatYen(charged.amount)}
          message="チャージしました"
          details={[{ label: '現在の残高', value: formatYen(charged.balance) }]}
        />
        <Link className="button" to="/">
          ホームへ戻る
        </Link>
      </section>
    )
  }

  return (
    <section className="page">
      <PageHeader title="チャージ" />
      <p className="muted">現在の残高：{balance === null ? (error ? '—' : <Skeleton width="5em" />) : formatYen(balance)}</p>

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
    </section>
  )
}
