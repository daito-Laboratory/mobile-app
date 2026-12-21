import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchBalance } from '../api/balance.js'
import { formatYen } from '../utils/format.js'

// 残高表示カード（ホーム画面に置く）
export default function BalanceCard() {
  const [balance, setBalance] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => setError(e.message))
  }, [])

  return (
    <div className="balance-card">
      <p className="balance-label">残高</p>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <p className="balance-amount">{balance === null ? '…' : formatYen(balance)}</p>
      )}
      <Link className="button button-light" to="/charge">
        チャージ
      </Link>
    </div>
  )
}
