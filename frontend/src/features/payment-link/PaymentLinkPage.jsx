// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BackLink from '../../components/BackLink.jsx'
import { formatUser, formatYen } from '../../utils/format.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import { fetchPaymentLink, payPaymentLink, paymentLinkUrl } from './paymentLinkApi.js'
import './paymentLink.css'

// 請求リンクを開いた画面（/pay/<番号>）。だれに・いくらかを DB から読み、「承認して送金する」で作った人へ送金する。
// ログインしていない人は、先に新規登録（またはログイン）してからこの画面に戻ってくる（components/RequireAuth.jsx）
export default function PaymentLinkPage() {
  const { id } = useParams()
  const [link, setLink] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shortOfBalance, setShortOfBalance] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let ignore = false
    fetchPaymentLink(id)
      .then((data) => {
        if (!ignore) setLink(data)
      })
      .catch((e) => {
        if (!ignore) setLoadError(e.message) // 例：請求リンクが見つかりません
      })
    return () => {
      ignore = true
    }
  }, [id])

  async function handlePay() {
    setBusy(true)
    setError('')
    setShortOfBalance(false)
    try {
      await payPaymentLink(id)
      setDone(true)
    } catch (e) {
      setError(e.message) // 例：残高が不足しています
      setShortOfBalance(e.status === 422)
    } finally {
      setBusy(false)
    }
  }

  if (loadError) {
    return (
      <section className="page payment-link-page">
        <h1>請求</h1>
        <p role="alert" className="error">{loadError}</p>
        <Link className="button" to="/">ホームに戻る</Link>
      </section>
    )
  }
  if (!link) return <p className="page muted">読み込み中…</p>

  const name = formatUser(link)

  const finished = !link.mine && (done || link.paid)

  return (
    <section className="page payment-link-page">
      {!finished && <BackLink />}
      <h1>請求</h1>
      <article className="payment-link">
        {link.mine ? (
          <>
            <h2>あなたが作った請求リンクです</h2>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
            <p className="muted">請求する相手に、このリンクを送ってください。</p>
            <CopyLinkButtons url={paymentLinkUrl(id)} />
          </>
        ) : finished ? (
          <>
            <h2 role="status">{done ? '送金しました' : 'この請求は送金済みです'}</h2>
            <span>{name}へ</span>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
          </>
        ) : (
          <>
            <h2>請求が届いています</h2>
            <span>{name}から</span>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
            <p className="muted">「承認して送金する」を押すと、{name}へ送金します。送金は取り消せません。</p>
            {error && <p role="alert" className="error">{error}</p>}
            {/* 登録したばかりの人は残高が0円なので、チャージへ案内する */}
            {shortOfBalance && (
              <p className="muted">
                <Link to="/charge">チャージ</Link>してから、もう一度このリンクを開いてください。
              </p>
            )}
            <button className="button" type="button" disabled={busy} onClick={handlePay}>
              {busy ? '送金中…' : '承認して送金する'}
            </button>
          </>
        )}
      </article>
      {finished && <Link className="button" to="/">ホームに戻る</Link>}
    </section>
  )
}
