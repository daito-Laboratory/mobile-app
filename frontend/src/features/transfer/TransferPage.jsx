// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Skeleton } from '../../components/Loading.jsx'
import { fetchBalance } from '../balance/balanceApi.js'
import PaymentRequests from '../payment/PaymentRequests.jsx'
import RecipientField from './RecipientField.jsx'
import { fetchRecipient, MAX_TRANSFER_AMOUNT } from './transferApi.js'
import { formatYen } from '../../utils/format.js'
import './transfer.css'

// 送金画面（相手のユーザーIDか電話番号と、金額を入力 → 確認画面へ）
export default function TransferPage() {
  const navigate = useNavigate()
  // 確認画面から「戻る」で来たときは、入力していた値を復元する
  // お知らせの請求を押して来たときは、その請求の番号（paymentRequestId）が入っている
  const back = useLocation().state

  const [userCode, setUserCode] = useState(back?.recipient?.userCode ?? '')
  const [amount, setAmount] = useState(back?.amount ? String(back.amount) : '')
  const [balance, setBalance] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const loadBalance = useCallback(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => setError(e.message))
  }, [])
  useEffect(loadBalance, [loadBalance])

  const value = Number(amount)
  const amountError =
    amount === ''
      ? ''
      : !Number.isInteger(value) || value < 1
        ? '1円以上の整数で入力してください'
        : value > MAX_TRANSFER_AMOUNT
          ? `1回の送金は${formatYen(MAX_TRANSFER_AMOUNT)}までです`
          : balance !== null && value > balance
            ? '残高が不足しています'
            : ''
  const canSubmit = userCode.trim() !== '' && amount !== '' && !amountError && !checking

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    setChecking(true)
    setError('')
    try {
      // 相手が存在するか・自分でないかをサーバーで確認してから確認画面へ
      const recipient = await fetchRecipient(userCode)
      navigate('/transfer/confirm', { state: { recipient, amount: value } })
    } catch (err) {
      setError(err.message)
    } finally {
      setChecking(false)
    }
  }

  return (
    <section className="page">
      <h1>送金</h1>
      <p className="muted">現在の残高：{balance === null ? (error ? '—' : <Skeleton width="5em" />) : formatYen(balance)}</p>

      <form className="transfer-form" onSubmit={handleSubmit}>
        <RecipientField label="送金先のユーザーIDまたは電話番号" value={userCode} onChange={setUserCode} />

        <label className="transfer-field">
          金額（円）
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max={MAX_TRANSFER_AMOUNT}
            placeholder="例：1000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        {amountError && <p className="error">{amountError}</p>}
        {error && <p className="error">{error}</p>}

        <button className="button" type="submit" disabled={!canSubmit}>
          {checking ? '確認中…' : '確認へ'}
        </button>
      </form>

      <PaymentRequests onPaid={loadBalance} focusId={back?.paymentRequestId} />
    </section>
  )
}
