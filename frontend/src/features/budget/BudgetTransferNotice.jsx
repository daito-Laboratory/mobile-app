// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useEffect, useState } from 'react'
import { previewBudget } from './budgetApi.js'
import { formatYen } from '../../utils/format.js'
import './budget.css'

function noticeText({ spent, monthlyLimit }) {
  if (spent > monthlyLimit) return `この送金で上限を${formatYen(spent - monthlyLimit)}超えます`
  if (spent === monthlyLimit) return 'この送金で上限に達します'
  return `この送金で上限まであと${formatYen(monthlyLimit - spent)}になります`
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
    </div>
  )
}
