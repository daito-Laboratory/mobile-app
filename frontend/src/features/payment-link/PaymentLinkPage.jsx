// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import Complete from '../../components/Complete.jsx'
import { Spinner } from '../../components/Loading.jsx'
import MemoField from '../transfer/MemoField.jsx'
import { formatYen } from '../../utils/format.js'
import CopyLinkButtons from './CopyLinkButtons.jsx'
import ShortageCharge from './ShortageCharge.jsx'
import { fetchPaymentLink, payPaymentLink, paymentLinkUrl } from './paymentLinkApi.js'
import './paymentLink.css'

// 請求リンクを開いた画面（/pay/<番号>）。だれに・いくらかを DB から読み、「承認して送金」で作った人へ送金する。
// ログインしていない人は、先に新規登録（またはログイン）してからこの画面に戻ってくる（components/RequireAuth.jsx）
export default function PaymentLinkPage() {
  const { id } = useParams()
  return <PaymentLinkContent key={id} id={id} />
}

function PaymentLinkContent({ id }) {
  const [link, setLink] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [memo, setMemo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shortOfBalance, setShortOfBalance] = useState(false)
  const [charged, setCharged] = useState(null) // この画面でチャージしたとき: { amount, balance }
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

  // この画面でチャージできたら、不足の表示を消して、もう一度「承認して送金」を押してもらう
  function handleCharged(result) {
    setCharged(result)
    setShortOfBalance(false)
    setError('')
  }

  async function handlePay() {
    setBusy(true)
    setError('')
    setShortOfBalance(false)
    setCharged(null)
    try {
      await payPaymentLink(id, memo.trim() || undefined)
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
        <Link className="button" to="/">ホームへ戻る</Link>
      </section>
    )
  }
  // 払う・支払い済み・自分のリンクで形が変わるので、届くまでカードの中は「くるくる」だけにする
  if (!link) {
    return (
      <section className="page payment-link-page">
        <h1>請求</h1>
        <article className="payment-link">
          <Spinner />
        </article>
        <Link className="button button-outline" to="/">ホームへ戻る</Link>
      </section>
    )
  }

  const name = `${link.displayName} さん`

  if (done) {
    return (
      <section className="page payment-link-page">
        <h1>送金完了</h1>
        <Complete amount={formatYen(link.amount)} message={`${name}に送金しました`} />
        <Link className="button" to="/">ホームへ戻る</Link>
      </section>
    )
  }

  return (
    <section className="page payment-link-page">
      <h1>請求</h1>
      <article className="payment-link">
        {link.mine ? (
          <>
            <h2>あなたが作った請求リンクです</h2>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
            {link.memo && <p className="request-memo">メモ：{link.memo}</p>}
            <p className="muted">払ってほしい人に、このリンクを送ってください</p>
            <CopyLinkButtons url={paymentLinkUrl(id)} />
          </>
        ) : link.paid ? (
          <>
            <h2 role="status">この請求は支払い済みです</h2>
            <span className="payment-link-person"><Avatar name={link.displayName} userCode={link.userCode} />{name}へ</span>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
            {link.memo && <p className="request-memo">メモ：{link.memo}</p>}
          </>
        ) : (
          <>
            <h2>請求が届いています</h2>
            <span className="payment-link-person"><Avatar name={link.displayName} userCode={link.userCode} />{name}から</span>
            <strong className="payment-link-amount">{formatYen(link.amount)}</strong>
            {link.memo && <p className="request-memo">メモ：{link.memo}</p>}
            <p className="muted">「承認して送金」を押すと、{name}へ送金します。送金は取り消せません</p>
            <MemoField value={memo} onChange={setMemo} disabled={busy} />
            {error && <p role="alert" className="error">{error}</p>}
            {/* 登録したばかりの人は残高が0円なので、この画面のままチャージできるようにする */}
            {shortOfBalance && <ShortageCharge price={link.amount} onCharged={handleCharged} />}
            {charged && (
              <p role="status">
                {formatYen(charged.amount)}チャージしました（残高：{formatYen(charged.balance)}）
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
