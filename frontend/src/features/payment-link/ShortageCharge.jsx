// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useEffect, useState } from 'react'
import { Skeleton } from '../../components/Loading.jsx'
import { formatYen } from '../../utils/format.js'
import { chargeBalance, fetchBalance, MAX_CHARGE_AMOUNT } from '../balance/balanceApi.js'

// 請求リンクを払うのに残高が足りないとき、この画面のままチャージする欄。
// 金額は不足分を最初から入れておく。チャージしたら onCharged を呼び、もう一度「承認して送金」を押してもらう
export default function ShortageCharge({ price, onCharged }) {
  const [balance, setBalance] = useState(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let ignore = false
    fetchBalance()
      .then((data) => {
        if (ignore) return
        setBalance(data.balance)
        setAmount(String(Math.max(price - data.balance, 1)))
      })
      .catch((e) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [price])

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
      onCharged({ amount: value, balance: data.balance })
    } catch (err) {
      setError(err.message) // 例：残高の上限（1,000,000円）を超えるためチャージできません
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="payment-link-charge" onSubmit={handleSubmit}>
      <p>
        現在の残高：{balance === null ? (error ? '—' : <Skeleton width="5em" />) : formatYen(balance)}
        {balance !== null && balance < price && `（あと${formatYen(price - balance)}足りません）`}
      </p>
      <label className="payment-link-charge-field">
        チャージする金額（円）
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max={MAX_CHARGE_AMOUNT}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      {inputError && <p className="error">{inputError}</p>}
      {error && <p className="error">{error}</p>}
      <button className="button button-outline" type="submit" disabled={amount === '' || !!inputError || sending}>
        {sending ? 'チャージ中…' : 'チャージする'}
      </button>
    </form>
  )
}
