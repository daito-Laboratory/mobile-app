// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useEffect, useState } from 'react'
import { formatYen } from '../../utils/format.js'
import { previewBudget } from './budgetApi.js'
import { usedPercent } from './budgetText.js'
import './budget.css'

function noticeText(budget) {
  const over = budget.spent - budget.monthlyLimit
  if (over > 0) return `使いすぎ：この送金で、今月の上限を${formatYen(over)}超えます`
  if (over === 0) return '使いすぎ：この送金で、今月の上限に達します'
  return `注意：この送金で、今月の上限の${usedPercent(budget)}%を使うことになります`
}

// 送金確認画面に置くお知らせ。送金すると上限の80%以上になるときだけ出す（送金は止めない）
export default function BudgetTransferNotice({ amount }) {
  const [budget, setBudget] = useState(null)

  useEffect(() => {
    let ignore = false
    previewBudget(amount)
      .then((data) => {
        if (!ignore) setBudget(data)
      })
      // 取れなくても送金はできるので、お知らせを出さないだけにする
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [amount])

  if (budget?.status !== 'CAUTION' && budget?.status !== 'WARNING') return null

  return (
    <div className={`budget-notice budget-notice--${budget.status.toLowerCase()}`} role="status">
      <p className="budget-notice__text">{noticeText(budget)}</p>
      <p className="budget-notice__sub">
        送金後の使用金額 {formatYen(budget.spent)} / 上限 {formatYen(budget.monthlyLimit)}
      </p>
    </div>
  )
}
