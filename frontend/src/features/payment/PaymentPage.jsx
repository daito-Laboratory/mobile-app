import { useState } from 'react'
import { Link } from 'react-router-dom'
import { lookupUser } from '../../api/authApi.js'
import MemoField from '../transfer/MemoField.jsx'
import Avatar from '../../components/Avatar.jsx'
import Complete from '../../components/Complete.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import PersonPicker from '../transfer/PersonPicker.jsx'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import usePersonPicker from '../transfer/usePersonPicker.js'
import { createRequest } from './paymentApi.js'
import './payment.css'

// IDで請求（docs/payment-request.md）：相手を選ぶ → 金額を入力 → 確認 → 完了。画面の作りは送金とそろえる
export default function PaymentPage() {
  const picker = usePersonPicker(lookupUser)
  const [step, setStep] = useState('select') // select → amount → confirm → sent
  const [payer, setPayer] = useState(null) // 請求する相手
  const [memo, setMemo] = useState('')
  const [amount, setAmount] = useState('')
  const [requestId, setRequestId] = useState('') // 重複防止用のID。相手か金額を変えるまで同じものを使う
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function choosePayer(person) {
    setMemo('')
    setPayer(person)
    setAmount('')
    setRequestId(crypto.randomUUID())
    setStep('amount')
  }

  function changeAmount(event) {
    setAmount(event.target.value)
    setRequestId(crypto.randomUUID())
  }

  async function notify() {
    setBusy(true)
    setError('')
    try {
      await createRequest({ payerUserCode: payer.userCode, amount: Number(amount), requestId, memo: memo.trim() || undefined })
      setStep('sent')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (step === 'select') {
    return (
      <section className="page transfer-select">
        <PageHeader title="IDで請求" backTo="/payment/method" backLabel="請求方法の選択に戻る" />
        <PersonPicker picker={picker} onChoose={choosePayer} />
      </section>
    )
  }

  if (step === 'amount') {
    const value = Number(amount)
    const amountError =
      amount === ''
        ? ''
        : !Number.isInteger(value) || value < 1
          ? '1円以上の整数で入力してください'
          : value > MAX_TRANSFER_AMOUNT
            ? `1回の請求は${formatYen(MAX_TRANSFER_AMOUNT)}までです`
            : ''
    const canSubmit = amount !== '' && !amountError
    return (
      <section className="page">
        <PageHeader title="金額を入力" onBack={() => setStep('select')} backLabel="請求する相手の選択に戻る" />
        <div className="person is-selected" aria-label="請求する相手">
          <Avatar name={payer.displayName} userCode={payer.userCode} />
          <span className="person__name">{payer.displayName}</span>
        </div>
        <form
          className="transfer-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (canSubmit) setStep('confirm')
          }}
        >
          <label className="transfer-field">
            請求金額（円）
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max={MAX_TRANSFER_AMOUNT}
              placeholder="例：1000"
              value={amount}
              onChange={changeAmount}
              autoFocus
            />
          </label>
          {amountError ? (
            <p className="error">{amountError}</p>
          ) : (
            <p className="muted">{formatYen(1)}〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
          )}
          <button className="button" type="submit" disabled={!canSubmit}>確認へ</button>
        </form>
      </section>
    )
  }

  if (step === 'sent') {
    return (
      <section className="page">
        <h1>請求完了</h1>
        <Complete amount={formatYen(Number(amount))} message={`${payer.displayName} さんに請求しました`} />
        <Link className="button" to="/">ホームへ戻る</Link>
      </section>
    )
  }

  function backToAmount() {
    setError('')
    setStep('amount')
  }

  return (
    <section className="page payment">
      <PageHeader title="請求確認" onBack={backToAmount} backLabel="金額の入力に戻る" />
      <article>
        <h2>相手に請求する</h2>
        <span className="payment-payer"><Avatar name={payer.displayName} userCode={payer.userCode} />{payer.displayName} さんへ</span>
        <strong>{formatYen(Number(amount))}</strong>
        <p className="muted">相手が承認すると送金されます。請求後は取り消せません。</p>
        <MemoField value={memo} onChange={setMemo} disabled={busy} />
        <button className="button" disabled={busy} onClick={notify}>
          {busy ? '請求中…' : '相手に請求する'}
        </button>
        <button className="button button-outline" disabled={busy} onClick={backToAmount}>
          戻って修正する
        </button>
      </article>
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  )
}
