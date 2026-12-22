import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchHistory } from '../api/historyApi.js'
import TransactionItem from './history/TransactionItem.jsx'

// 履歴画面（ログイン中ユーザーが送った・受け取った送金の一覧）
export default function HistoryPage() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchHistory()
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
          {transactions.map((transaction) => (
            <TransactionItem key={transaction.id} transaction={transaction} />
          ))}
        </ul>
      )}
    </section>
  )
}
