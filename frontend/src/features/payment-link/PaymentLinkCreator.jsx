// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useState } from 'react'
import { fetchMe } from '../../api/authApi.js'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import { paymentLinkUrl } from './paymentLink.js'
import './paymentLink.css'

// 請求画面に置く「リンクで請求する」。金額だけ決めてリンクを作り、相手に送ってもらう
export default function PaymentLinkCreator() {
  const [link, setLink] = useState(null) // { url, amount }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const amount = Number(new FormData(event.currentTarget).get('amount'))
    setBusy(true)
    setError('')
    try {
      // リンクには、払ってもらう先として自分のユーザーIDを入れる
      const me = await fetchMe()
      setLink({ url: paymentLinkUrl(me.userCode, amount), amount })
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
        <p className="muted">1人あたり {formatYen(link.amount)}。このリンクを開いた人は、あなたに送金できます</p>
        <CopyLinkButtons url={link.url} />
        <button className="button button-outline" type="button" onClick={() => setLink(null)}>
          別のリンクを作る
        </button>
      </article>
    )
  }

  return (
    <form className="payment-link" onSubmit={handleSubmit} aria-label="リンクで請求">
      <h2>リンクで請求する</h2>
      <p className="muted">
        相手のIDがわからなくても、リンクを送るだけで請求できます。アプリを使っていない人は、登録してから払えます。割り勘のときは、グループにそのまま送れます
      </p>
      <label className="field">1人あたりの金額（円）
        <input name="amount" type="number" inputMode="numeric" required min="1" max={MAX_TRANSFER_AMOUNT} />
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button" disabled={busy}>{busy ? '作成中…' : 'リンクを作る'}</button>
    </form>
  )
}
