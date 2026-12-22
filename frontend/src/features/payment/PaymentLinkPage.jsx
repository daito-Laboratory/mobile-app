import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { fetchBalance } from '../balance/balanceApi.js'
import BudgetTransferNotice from '../budget/BudgetTransferNotice.jsx'
import { fetchLink, payLink } from './paymentLinkApi.js'
import PaymentLinkShare from './PaymentLinkShare.jsx'
import './payment.css'

// 請求リンク（/pay/〜）を開いた画面。別のリンクに移ったときは、前の表示を残さず作り直す
export default function PaymentLinkPage() {
  const { token } = useParams()
  return <PaymentLinkDetail key={token} token={token} />
}

function PaymentLinkDetail({ token }) {
  const [link, setLink] = useState(null)
  const [balance, setBalance] = useState(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([fetchLink(token), fetchBalance()])
      .then(([data, account]) => {
        if (ignore) return
        setLink(data)
        setBalance(account.balance)
      })
      .catch((e) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [token])

  async function pay() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await payLink(token)
      setDone(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page payment">
      <h1>請求の確認</h1>
      {!link && !error && <p className="muted">読み込み中…</p>}
      {link && (
        <article>
          <LinkBody link={link} balance={balance} done={done} busy={busy} onPay={pay} />
        </article>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <Link to="/">ホームに戻る</Link>
    </section>
  )
}

function LinkBody({ link, balance, done, busy, onPay }) {
  const amount = <strong>{formatYen(link.amount)}</strong>
  const requester = `${link.displayName}（${link.userCode}）さん`

  if (done) {
    return (
      <>
        <h2 role="status">支払いました</h2>
        <span>{requester}へ</span>
        {amount}
      </>
    )
  }
  if (link.paid) {
    return (
      <>
        <h2>この請求は支払い済みです</h2>
        {amount}
      </>
    )
  }
  if (link.mine) {
    return (
      <>
        <h2>あなたが作った請求です（未払い）</h2>
        {amount}
        <PaymentLinkShare link={link} />
      </>
    )
  }

  const short = balance < link.amount
  return (
    <>
      <span>{requester}から</span>
      {amount}
      <p className="muted">あなたの残高：{formatYen(balance)}</p>
      <BudgetTransferNotice amount={link.amount} />
      {short ? (
        <>
          <p className="error">残高が足りません。チャージすると、この請求に戻って支払えます。</p>
          <Link className="button" to="/charge" state={{ returnTo: `/pay/${link.token}` }}>チャージする</Link>
        </>
      ) : (
        <>
          <p className="muted">知っている人からの請求か、確認してから支払ってください。</p>
          <button className="button" type="button" disabled={busy} onClick={onPay}>
            {busy ? '支払い中…' : '支払う'}
          </button>
        </>
      )}
    </>
  )
}
