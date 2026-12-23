// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import BudgetAvatar from './BudgetAvatar.jsx'
import BudgetMeter from './BudgetMeter.jsx'
import { fetchBudget } from './budgetApi.js'
import { statusMessage } from './budgetText.js'
import { formatYen } from '../../utils/format.js'
import './budget.css'

// ホームに置くカード。自分のアイコン（使いすぎで色が変わる）と今月の使用金額。押すと /budget へ
export default function BudgetCard({ displayName }) {
  const [budget, setBudget] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchBudget()
      .then(setBudget)
      .catch((e) => setError(e.message))
  }, [])

  return (
    <Link className="budget-card" to="/budget">
      <BudgetAvatar displayName={displayName} status={budget?.status} showLabel={false} />
      <span className="budget-card__body">
        <span className="budget-card__title">
          今月の使用金額
          <span className="budget-card__more">{budget?.status === 'UNSET' ? '設定する ›' : '詳細 ›'}</span>
        </span>
        {error ? (
          <span className="error">{error}</span>
        ) : (
          <>
            <span className="budget-card__amount">
              {budget ? formatYen(budget.spent) : '…'}
              {budget && budget.monthlyLimit !== null && (
                <span className="budget-limit"> / {formatYen(budget.monthlyLimit)}</span>
              )}
            </span>
            {budget && <BudgetMeter budget={budget} />}
            {budget && <span className="budget-card__message">{statusMessage(budget)}</span>}
          </>
        )}
      </span>
    </Link>
  )
}
