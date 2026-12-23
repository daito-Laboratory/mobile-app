import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchHome } from '../api/homeApi.js'
import BalanceCard from '../features/balance/BalanceCard.jsx'
import { fetchBalance } from '../features/balance/balanceApi.js'
import HomeHeader from './home/HomeHeader.jsx'
import QuickSend from './home/QuickSend.jsx'
import './HomePage.css'

// ホーム（残高）画面。部品を先に並べ、名前や相手などのデータは届いたところから出す
export default function HomePage() {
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
  }, [])

  return (
    <section className="page home">
      <HomeHeader displayName={home?.user.displayName} loading={!home && !error} />
      {error && <p className="error" role="alert">{error}</p>}

      {/* 残高表示は残高機能（山崎）の部品 */}
      <BalanceCard />
      <Link className="button" to="/history">取引履歴を見る</Link>

      <QuickSend
        partners={home?.frequentPartners}
        partnersError={error !== ''}
        balance={balance}
        balanceError={balanceError}
      />
    </section>
  )
}
