import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import { lookupUser } from '../../api/authApi.js'
import { createRequest } from './paymentApi.js'
import PaymentLinkCreator from '../payment-link/PaymentLinkCreator.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import './payment.css'

export default function PaymentPage() {
  const [request, setRequest] = useState(null)
  const [step, setStep] = useState('input')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function review(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payerUserCode = form.get('code').trim()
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

  return (
    <section className="page payment">
      <PageHeader title="個人への請求" backTo="/payment" backLabel="請求方法の選択に戻る" />
      {step === 'input' ? (
        <form onSubmit={review}>
          <h2>① 相手と金額を入力</h2>
          <label className="field">相手のユーザーIDまたは電話番号
            <input name="code" required autoCapitalize="none" autoComplete="off"
              placeholder="例：bob / 09012345678" defaultValue={request?.payerUserCode} />
          </label>
          <label className="field">請求金額（円）
            <input name="amount" type="number" inputMode="numeric" required
              min="1" max={MAX_TRANSFER_AMOUNT} defaultValue={request?.amount} />
          </label>
          <p className="muted">1円〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
          <button className="button" disabled={busy}>次へ</button>
        </form>
      ) : (
        <article>
          <h2 role="status">{step === 'sent' ? '相手に請求しました' : '② 相手に請求する'}</h2>
          <span>請求先：{request.payerName} さん</span>
          <strong>{formatYen(request.amount)}</strong>
          {step === 'sent' ? (
            <Link className="button" to="/">ホームに戻る</Link>
          ) : (
            <>
              <p className="muted">相手が承認すると送金されます。請求後は取り消せません。</p>
              <button className="button" disabled={busy} onClick={notify}>
                {busy ? '請求中…' : '相手に請求する'}
              </button>
              <button className="button button-outline" disabled={busy}
                onClick={() => { setError(''); setStep('input') }}>
                戻って修正する
              </button>
            </>
          )}
        </article>
      )}
      {error && <p role="alert" className="error">{error}</p>}

      {/* 相手のIDがわからないときは、リンクで請求する（請求リンク機能（加茂）の部品） */}
      {step === 'input' && <PaymentLinkCreator />}
    </section>
  )
}
