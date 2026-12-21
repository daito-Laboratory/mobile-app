import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.js'

// ログイン機能が未実装のため、初期データのデモユーザーを表示する
const DEMO_USER_CODE = 'alice'
const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

export default function HistoryPage() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get(`/transfers?userCode=${encodeURIComponent(DEMO_USER_CODE)}`)
      .then(setTransactions)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="page">
      <h1>履歴</h1>
      <Link className="history-back" to="/">← ホームに戻る</Link>
      {loading && <p className="history-message">履歴を読み込み中...</p>}
      {!loading && error && <p className="history-message history-error" role="alert">{error}</p>}
      {!loading && !error && transactions.length === 0 && (
        <p className="history-message">取引履歴はありません</p>
      )}
      {!loading && !error && transactions.length > 0 && (
        <ul className="transaction-list">
          {transactions.map((transaction) => {
            const sent = transaction.direction === 'SENT'
            return (
              <li className="transaction-item" key={transaction.id}>
                <div className="transaction-details">
                  <span className={sent ? 'transaction-direction sent' : 'transaction-direction received'}>
                    {sent ? '送った' : '受け取った'}
                  </span>
                  <span className="transaction-partner">{transaction.partnerName}</span>
                  <time className="transaction-date" dateTime={transaction.createdAt}>
                    {dateTimeFormatter.format(new Date(transaction.createdAt))}
                  </time>
                </div>
                <span className={sent ? 'transaction-amount sent' : 'transaction-amount received'}>
                  {sent ? '-' : '+'}{Number(transaction.amount).toLocaleString('ja-JP')}円
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
