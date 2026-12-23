import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import { lookupUser } from '../../api/authApi.js'
import RecipientField from '../transfer/RecipientField.jsx'
import { createRequest } from './paymentApi.js'
import Avatar from '../../components/Avatar.jsx'
import Complete from '../../components/Complete.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import './payment.css'

export default function PaymentPage() {
  const [request, setRequest] = useState(null)
  const [userCode, setUserCode] = useState('')
  const [step, setStep] = useState('input')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function review(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payerUserCode = userCode.trim()
    const amount = Number(form.get('amount'))
    if (!payerUserCode) {
      setError('相手のユーザーIDか電話番号を入力してください')
      return
    }
    setError('')
    // ユーザーIDか電話番号から相手を探し、確認画面では名前を出す（電話番号は画面に残さない）
    setBusy(true)
    lookupUser(payerUserCode)
      .then((payer) => {
        // 通信エラー後に同じ内容で再試行するときは、重複防止用のIDを維持する。
        if (request?.payerUserCode !== payer.userCode || request.amount !== amount) {
          setRequest({ payerUserCode: payer.userCode, payerName: payer.displayName, amount, requestId: crypto.randomUUID() })
        }
        setStep('confirm')
      })
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false))
  }

  async function notify() {
    setBusy(true)
    setError('')
    try {
      const { payerUserCode, amount, requestId } = request
      await createRequest({ payerUserCode, amount, requestId })
      setStep('sent')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (step === 'sent') {
    return (
      <section className="page">
        <h1>請求完了</h1>
        <Complete amount={formatYen(request.amount)} message={`${request.payerName} さんに請求しました`} />
        <Link className="button" to="/">ホームへ戻る</Link>
      </section>
    )
  }

  return (
    <section className="page payment">
      <PageHeader title="IDで請求" backTo="/payment/method" backLabel="請求方法の選択に戻る" />
      {step === 'input' ? (
        <form onSubmit={review}>
          <h2>IDと金額を入力</h2>
          <RecipientField label="相手のユーザーIDまたは電話番号" value={userCode} onChange={setUserCode} />
          <label className="field">請求金額（円）
            <input name="amount" type="number" inputMode="numeric" required
              min="1" max={MAX_TRANSFER_AMOUNT} defaultValue={request?.amount} />
          </label>
          <p className="muted">{formatYen(1)}〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
          <button className="button" disabled={busy}>次へ</button>
        </form>
      ) : (
        <article>
          <h2>相手に請求する</h2>
          <span className="payment-payer"><Avatar name={request.payerName} userCode={request.payerUserCode} />{request.payerName} さんへ</span>
          <strong>{formatYen(request.amount)}</strong>
          <p className="muted">相手が承認すると送金されます。請求後は取り消せません。</p>
          <button className="button" disabled={busy} onClick={notify}>
            {busy ? '請求中…' : '相手に請求する'}
          </button>
          <button className="button button-outline" disabled={busy}
            onClick={() => { setError(''); setStep('input') }}>
            戻って修正する
          </button>
        </article>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </section>
  )
}
