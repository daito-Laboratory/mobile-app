import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchHome } from '../api/homeApi.js'
import BalanceCard from '../features/balance/BalanceCard.jsx'
import PaymentRequests from '../features/payment/PaymentRequests.jsx'
import { fetchBalance } from '../features/balance/balanceApi.js'
import BudgetCard from '../features/budget/BudgetCard.jsx'
import HomeHeader from './home/HomeHeader.jsx'
import QuickSend from './home/QuickSend.jsx'
import './HomePage.css'

// ホーム（残高）画面。データを取ってきて、部品を並べる
export default function HomePage() {
  const [revision, setRevision] = useState(0)
  const [home, setHome] = useState(null)
  const [error, setError] = useState('')
  // 送金できる金額のチェック用の残高（accounts.balance）。表示は BalanceCard（残高機能）が行う
  const [balance, setBalance] = useState(null)
  const [balanceError, setBalanceError] = useState(false)

  useEffect(() => {
    let ignore = false
    fetchHome()
      .then((data) => {
        if (!ignore) setHome(data)
      })
      .catch((e) => {
        if (!ignore) setError(e.message)
      })
    fetchBalance()
      .then((data) => {
        if (!ignore) {
          setBalance(data.balance)
          setBalanceError(false)
        }
      })
      .catch(() => {
        if (!ignore) setBalanceError(true)
      })
    return () => {
      ignore = true
    }
  }, [revision])

  if (error) return <p className="page home-message home-message--error">{error}</p>
  if (!home) return <p className="page home-message">読み込み中…</p>

  return (
    <section className="page home">
      <HomeHeader displayName={home.user.displayName} />

      {/* 残高表示は残高機能（山崎）の部品 */}
      <BalanceCard key={`balance-${revision}`} />
      <PaymentRequests onPaid={() => setRevision((value) => value + 1)} />
      {/* 今月の使用金額と、使いすぎで色が変わるアイコンは使いすぎ機能（山崎）の部品 */}
      <BudgetCard key={`budget-${revision}`} displayName={home.user.displayName} />
      <Link className="button" to="/history">取引履歴を見る</Link>
      <Link className="button button-outline" to="/groups">グループ</Link>

      <QuickSend partners={home.frequentPartners} balance={balance} balanceError={balanceError} />
    </section>
  )
}
