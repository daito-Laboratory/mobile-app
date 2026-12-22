// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { usedPercent } from './budgetText.js'
import './budget.css'

// 上限に対してどこまで使ったかのバー（上限が未設定なら出さない）
export default function BudgetMeter({ budget }) {
  if (budget.monthlyLimit === null) return null
  const percent = usedPercent(budget)

  return (
    <span
      className={`budget-meter budget-meter--${budget.status.toLowerCase()}`}
      role="meter"
      aria-label="上限に対する今月の使用金額"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(percent, 100)}
      aria-valuetext={`${percent}%`}
    >
      <span className="budget-meter__fill" style={{ width: `${Math.min(percent, 100)}%` }} />
    </span>
  )
}
