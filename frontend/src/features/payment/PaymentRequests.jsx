import { useEffect, useState } from 'react'
import { formatYen } from '../../utils/format.js'
import { fetchPending, payRequest } from './paymentApi.js'
import './payment.css'

export default function PaymentRequests({ onPaid }) {
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (busy) return
    let ignore = false
    let loading = false
    async function refresh() {
      if (document.hidden || loading) return
      loading = true
      try {
        const data = await fetchPending()
        if (!ignore) {
          setItems(data)
          setLoadError('')
        }
      } catch (e) {
        if (!ignore) setLoadError(e.message)
      } finally {
        loading = false
      }
    }
    refresh()
    const timer = setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      ignore = true
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [busy])

  async function pay(item) {
    const summary = `${item.displayName}（${item.userCode}）さんに ${formatYen(item.amount)}`
    if (!window.confirm(`${summary} を送金しますか？`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await payRequest(item.id)
      setItems((list) => list.filter((row) => row.id !== item.id))
      setNotice(`${summary} を送金しました`)
      onPaid()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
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
        <article key={item.id}>
          <span>{item.displayName}（{item.userCode}）さんから</span>
          <strong>{formatYen(item.amount)}</strong>
          <button className="button" disabled={busy} onClick={() => pay(item)}>承認して送金</button>
        </article>
      ))}
    </section>
  )
}
