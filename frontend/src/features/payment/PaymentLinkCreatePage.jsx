import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import { createLink } from './paymentLinkApi.js'
import PaymentLinkShare from './PaymentLinkShare.jsx'
import './payment.css'

// 請求リンクを作る画面（相手のユーザーIDは不要）
export default function PaymentLinkCreatePage() {
  const [request, setRequest] = useState(null)
  const [link, setLink] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const amount = Number(new FormData(event.currentTarget).get('amount'))
    // 通信エラー後に同じ金額で再試行するときは、重複防止用のIDを維持する。
    const body = request?.amount === amount ? request : { amount, requestId: crypto.randomUUID() }
    setRequest(body)
    setBusy(true)
    setError('')
    try {
      setLink(await createLink(body))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page payment">
      <h1>リンクで請求</h1>
      {link ? (
        <article>
          <h2 role="status">請求リンクができました</h2>
          <strong>{formatYen(link.amount)}</strong>
          <PaymentLinkShare link={link} />
          <p className="muted">最初に支払った1人だけが使えます。リンクを知っている人は誰でも開けるので、請求する相手だけに送ってください。</p>
        </article>
      ) : (
        <form onSubmit={handleSubmit}>
          <p className="muted">相手のユーザーIDが分からなくても請求できます。</p>
          <label className="field">請求金額（円）
            <input name="amount" type="number" inputMode="numeric" required min="1" max={MAX_TRANSFER_AMOUNT} />
          </label>
          <p className="muted">1円〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
          <button className="button" disabled={busy}>{busy ? '作成中…' : 'リンクを作る'}</button>
        </form>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <Link to="/payment">請求に戻る</Link>
    </section>
  )
}
