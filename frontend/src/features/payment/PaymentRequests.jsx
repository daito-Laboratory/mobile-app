import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { payRequest } from './paymentApi.js'
import './payment.css'

// 届いた請求の一覧と承認（送金画面に置く）。一覧は Layout.jsx が取ったものを使う
// focusId：お知らせから開いた請求の番号（なければ undefined）
export default function PaymentRequests({ onPaid, focusId }) {
  const { items, loadError, reload } = useOutletContext().paymentRequests
  const [payingId, setPayingId] = useState(null) // 送金中の請求の番号
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // お知らせから来たときは、その請求まで動かして目立たせる
  const focusRef = useRef(null)
  const focusLoaded = items.some((item) => item.id === focusId)
  useEffect(() => {
    if (focusLoaded) focusRef.current?.scrollIntoView({ block: 'center' })
  }, [focusLoaded])

  async function pay(item) {
    const summary = `${item.displayName}（${item.userCode}）さんに ${formatYen(item.amount)}`
    if (!window.confirm(`${summary} を送金しますか？`)) return
    setPayingId(item.id)
    setError('')
    setNotice('')
    try {
      await payRequest(item.id)
      await reload()
      setNotice(`${summary} を送金しました`)
      onPaid()
    } catch (e) {
      setError(e.message)
    } finally {
      setPayingId(null)
    }
  }

  if (!items.length && !notice && !error && !loadError) return null

  return (
    <section className="payment" aria-label="請求">
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {loadError && <p role="alert" className="error">請求を取得できません。{loadError}</p>}
      {items.length > 0 && <h2>届いた請求（{items.length}件）</h2>}
      {items.map((item) => (
        <article
          key={item.id}
          ref={item.id === focusId ? focusRef : undefined}
          className={item.id === focusId ? 'payment-focused' : undefined}
        >
          <span>{item.displayName}（{item.userCode}）さんから</span>
          <strong>{formatYen(item.amount)}</strong>
          <button className="button" disabled={payingId !== null} onClick={() => pay(item)}>
            {payingId === item.id ? '送金中…' : '承認して送金'}
          </button>
        </article>
      ))}
    </section>
  )
}
