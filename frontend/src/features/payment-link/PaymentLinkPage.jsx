// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchMe } from '../../api/authApi.js'
import { formatYen } from '../../utils/format.js'
import { fetchRecipient, sendTransfer } from '../transfer/transferApi.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import { paymentLinkUrl, readPaymentLink } from './paymentLink.js'
import './paymentLink.css'

// 請求リンクを開いた画面（/pay?to=ユーザーID&amount=金額）。内容を確かめて「承認して送金」を押すと、普通の送金をする。
// ログインしていない人は、先に新規登録（またはログイン）してからこの画面に戻ってくる（components/RequireAuth.jsx）
export default function PaymentLinkPage() {
  const [searchParams] = useSearchParams()
  const request = readPaymentLink(searchParams) // { to, amount }。リンクの形が正しくなければ null
  const to = request?.to
  const [view, setView] = useState(null) // { mine: true } か { mine: false, recipient: { userCode, displayName } }
  const [loadError, setLoadError] = useState('')
  // 同じ画面で送り直しても（ボタン連打・通信の再送）、送金は1回だけにする
  const [requestId] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shortOfBalance, setShortOfBalance] = useState(false)
  const [result, setResult] = useState(null) // 送金の結果

  useEffect(() => {
    if (!to) return
    let ignore = false
    fetchMe()
      .then((me) => (me.userCode === to ? { mine: true } : fetchRecipient(to).then((recipient) => ({ mine: false, recipient }))))
      .then((data) => {
        if (!ignore) setView(data)
      })
      .catch((e) => {
        if (!ignore) setLoadError(e.message) // 例：ユーザーIDが見つかりません
      })
    return () => {
      ignore = true
    }
  }, [to])

  async function handlePay() {
    setBusy(true)
    setError('')
    setShortOfBalance(false)
    try {
      setResult(await sendTransfer({ receiverUserCode: to, amount: request.amount, requestId }))
    } catch (e) {
      setError(e.message) // 例：残高が不足しています
      setShortOfBalance(e.status === 422)
    } finally {
      setBusy(false)
    }
  }

  const message = !request ? 'このリンクは正しくありません。請求した人に、もう一度送ってもらってください' : loadError
  if (message) {
    return (
      <section className="page payment-link-page">
        <h1>請求</h1>
        <p role="alert" className="error">{message}</p>
        <Link className="button" to="/">ホームへ戻る</Link>
      </section>
    )
  }
  if (!view) return <p className="page muted">読み込み中…</p>

  const name = view.mine ? '' : `${view.recipient.displayName}（${view.recipient.userCode}）さん`

  return (
    <section className="page payment-link-page">
      <h1>請求</h1>
      <article className="payment-link">
        {view.mine ? (
          <>
            <h2>あなたが作った請求リンクです</h2>
            <strong className="payment-link-amount">{formatYen(request.amount)}</strong>
            <p className="muted">払ってほしい人に、このリンクを送ってください</p>
            <CopyLinkButtons url={paymentLinkUrl(to, request.amount)} />
          </>
        ) : result ? (
          <>
            <h2 role="status">送金しました</h2>
            <span>{name}へ</span>
            <strong className="payment-link-amount">{formatYen(result.amount)}</strong>
            <p className="muted">送金後の残高 {formatYen(result.balance)}</p>
          </>
        ) : (
          <>
            <h2>請求が届いています</h2>
            <span>{name}から</span>
            <strong className="payment-link-amount">{formatYen(request.amount)}</strong>
            <p className="muted">「承認して送金」を押すと、{name}へ送金します。送金は取り消せません</p>
            {error && <p role="alert" className="error">{error}</p>}
            {/* 登録したばかりの人は残高が0円なので、チャージへ案内する */}
            {shortOfBalance && (
              <p className="muted">
                <Link to="/charge">チャージ</Link>してから、もう一度このリンクを開いてください
              </p>
            )}
            <button className="button" type="button" disabled={busy} onClick={handlePay}>
              {busy ? '送金中…' : '承認して送金'}
            </button>
          </>
        )}
      </article>
      <Link className="button button-outline" to="/">ホームへ戻る</Link>
    </section>
  )
}
