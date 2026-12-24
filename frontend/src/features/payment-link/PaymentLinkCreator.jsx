// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useState } from 'react'
import MemoField from '../transfer/MemoField.jsx'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import { createPaymentLink, paymentLinkUrl } from './paymentLinkApi.js'
import './paymentLink.css'

// 請求画面に置く「リンクで請求する」。金額と任意のメモを決めてリンクを作り、相手に送ってもらう
export default function PaymentLinkCreator() {
  const [link, setLink] = useState(null) // { url, amount }
  const [memo, setMemo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const amount = Number(new FormData(event.currentTarget).get('amount'))
    setBusy(true)
    setError('')
    try {
      // だれに・いくらかは DB に保存され、URL にはリンクの番号だけが入る
      const { id } = await createPaymentLink(amount, memo.trim() || undefined)
      setLink({ url: paymentLinkUrl(id), amount })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (link) {
    return (
      <article className="payment-link" aria-label="請求リンク">
        <h2 role="status">請求リンクができました</h2>
        <p className="muted">1人あたり {formatYen(link.amount)}。このリンクを送った人は、1人1回ずつ払えます</p>
        <CopyLinkButtons url={link.url} />
        <button className="button button-outline" type="button" onClick={() => { setMemo(''); setLink(null) }}>
          別のリンクを作る
        </button>
      </article>
    )
  }

  return (
    <form className="payment-link" onSubmit={handleSubmit} aria-label="リンクで請求">
      <label className="field">1人あたりの金額（円）
        <input name="amount" type="number" inputMode="numeric" required min="1" max={MAX_TRANSFER_AMOUNT} />
      </label>
      <p className="muted">{formatYen(1)}〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
      <MemoField value={memo} onChange={setMemo} disabled={busy} sharedLink />
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button" disabled={busy}>{busy ? '作成中…' : 'リンクを作る'}</button>
    </form>
  )
}
