// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useState } from 'react'
import HelpMark from '../../components/HelpMark.jsx'
import { formatYen } from '../../utils/format.js'
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import { createPaymentLink, paymentLinkUrl } from './paymentLinkApi.js'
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
      // だれに・いくらかは DB に保存され、URL にはリンクの番号だけが入る
      const { id } = await createPaymentLink(amount)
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
        <button className="button button-outline" type="button" onClick={() => setLink(null)}>
          別のリンクを作る
        </button>
      </article>
    )
  }

  return (
    <form className="payment-link" onSubmit={handleSubmit} aria-label="リンクで請求">
      <div className="payment-link-heading">
        <label htmlFor="payment-link-amount">1人あたりの金額（円）</label>
        <HelpMark topic="請求リンク">
          <ul>
            <li>相手のIDがわからなくても、リンクを送るだけで請求できます。</li>
            <li>アプリを使っていない人は、登録してから払えます。</li>
            <li>割り勘のときは、グループにそのまま送れます。</li>
          </ul>
        </HelpMark>
      </div>
      <div className="field">
        <input id="payment-link-amount" name="amount" type="number" inputMode="numeric" required min="1" max={MAX_TRANSFER_AMOUNT} />
      </div>
      <p className="muted">{formatYen(1)}〜{formatYen(MAX_TRANSFER_AMOUNT)}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button" disabled={busy}>{busy ? '作成中…' : 'リンクを作る'}</button>
    </form>
  )
}
