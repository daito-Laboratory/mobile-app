// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchBalance } from './balanceApi.js'
import { formatYen } from '../../utils/format.js'
import './balance.css'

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
      <div className="balance-meta">
        <span className="balance-label">残高</span>
        <Link className="balance-detail" to="/balance">
          詳細 ›
        </Link>
      </div>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <p className="balance-amount">{balance === null ? '…' : formatYen(balance)}</p>
      )}
      <Link className="button button-light" to="/charge">
        チャージする
      </Link>
    </div>
  )
}
