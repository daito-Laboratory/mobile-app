import { useState } from 'react'
import { Link } from 'react-router-dom'
import BackLink from '../../components/BackLink.jsx'
import { formatUser, formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import ContactPicker from '../contacts/ContactPicker.jsx'
import { useContacts } from '../contacts/useContacts.js'
import { createRequest } from './paymentApi.js'
import PaymentLinkCreator from '../payment-link/PaymentLinkCreator.jsx'
import './payment.css'

export default function PaymentPage() {
  const [request, setRequest] = useState(null)
  const [code, setCode] = useState('')
  const contacts = useContacts()
  const [step, setStep] = useState('input')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function review(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payerUserCode = code.trim()
    const amount = Number(form.get('amount'))
    if (!payerUserCode) {
      setError('相手のユーザーIDを入力してください')
      return
    }

    // 通信エラー後に同じ内容で再試行するときは、重複防止用のIDを維持する。
    if (request?.payerUserCode !== payerUserCode || request.amount !== amount) {
      setRequest({ payerUserCode, amount, requestId: crypto.randomUUID() })
    }
    setError('')
    setStep('confirm')
  }

  async function notify() {
    setBusy(true)
    setError('')
    try {
      await createRequest(request)
      setStep('sent')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  // 一覧にいる相手なら、確認のときに名前も出す
  const payer = contacts.find((c) => c.userCode === request?.payerUserCode)

  return (
    <section className="page payment">
      {/* 確認では「戻って修正する」、完了では「ホームに戻る」を使う */}
      {step === 'input' && <BackLink to="/payment">請求方法の選択に戻る</BackLink>}
      <h1>個人への請求</h1>
      {step === 'input' ? (
        <form onSubmit={review}>
          <h2>① 相手と金額を入力</h2>
          <ContactPicker label="請求する相手を選ぶ" contacts={contacts} selectedCodes={[code]}
            onSelect={({ userCode }) => setCode(userCode === code ? '' : userCode)} />
          <label className="field">相手のユーザーID
            <input required autoCapitalize="none" autoComplete="off"
              placeholder="例：bob" value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <label className="field">請求金額（円）
            <input name="amount" type="number" inputMode="numeric" required
              min="1" max={MAX_TRANSFER_AMOUNT} defaultValue={request?.amount} />
          </label>
          <p className="muted">{formatYen(1)}〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
          <button className="button">確認へ</button>
        </form>
      ) : (
        <article>
          <h2 role="status">{step === 'sent' ? '相手に請求しました' : '② 相手に請求する'}</h2>
          <span>請求先：{payer ? formatUser(payer) : `@${request.payerUserCode} さん`}</span>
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
