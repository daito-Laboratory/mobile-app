// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchMe } from '../../api/authApi.js'
import { formatYen } from '../../utils/format.js'
import BudgetAvatar from './BudgetAvatar.jsx'
import BudgetMeter from './BudgetMeter.jsx'
import ExpenseForm from './ExpenseForm.jsx'
import LimitForm from './LimitForm.jsx'
import { deleteExpense, fetchBudget, fetchExpenses } from './budgetApi.js'
import { statusMessage } from './budgetText.js'
import { CATEGORY_LABELS } from './categories.js'
import './budget.css'

// 使いすぎチェック画面（/budget）：今月の使用金額、上限の設定、買い物・その他の記録
export default function BudgetPage() {
  const [budget, setBudget] = useState(null)
  const [displayName, setDisplayName] = useState('')
  const [expenses, setExpenses] = useState([])
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const load = useCallback(
    () =>
      Promise.all([fetchBudget(), fetchExpenses()])
        .then(([nextBudget, nextExpenses]) => {
          setBudget(nextBudget)
          setExpenses(nextExpenses)
          setError('')
        })
        .catch((e) => setError(e.message)),
    [],
  )

  useEffect(() => {
    load()
    // 名前はアイコンに使うだけなので、取れなければアイコンを出さないだけにする
    fetchMe()
      .then((me) => setDisplayName(me.displayName))
      .catch(() => {})
  }, [load])

  async function handleDelete(id) {
    setDeletingId(id)
    try {
      await deleteExpense(id)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="page">
      <h1>使いすぎチェック</h1>
      <Link className="history-back" to="/">
        ← ホームに戻る
      </Link>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!budget && !error && <p className="muted">読み込み中…</p>}

      {budget && (
        <>
          <div className="budget-summary">
            <div className="budget-summary__head">
              {displayName && <BudgetAvatar displayName={displayName} status={budget.status} showLabel={false} />}
              <div>
                <p className="muted">{Number(budget.month.slice(5))}月の使用金額</p>
                <p className="budget-summary__amount">
                  {formatYen(budget.spent)}
                  {budget.monthlyLimit !== null && (
                    <span className="budget-limit"> / {formatYen(budget.monthlyLimit)}</span>
                  )}
                </p>
              </div>
            </div>
            <BudgetMeter budget={budget} />
            <p className="budget-summary__message">{statusMessage(budget)}</p>
            <dl className="budget-breakdown">
              <div>
                <dt>買い物</dt>
                <dd>{formatYen(budget.breakdown.shopping)}</dd>
              </div>
              <div>
                <dt>送金</dt>
                <dd>{formatYen(budget.breakdown.transfer)}</dd>
              </div>
              <div>
                <dt>その他</dt>
                <dd>{formatYen(budget.breakdown.other)}</dd>
              </div>
            </dl>
            <p className="muted budget-note">
              毎月1日に0円に戻ります。チャージと受け取った金額は含みません。上限を超えても送金はできます。
            </p>
          </div>

          <h2 className="budget-heading">上限</h2>
          <LimitForm monthlyLimit={budget.monthlyLimit} onSaved={setBudget} />

          <h2 className="budget-heading">買い物・その他を記録</h2>
          <p className="muted budget-note">送金は自動で入ります。ここで記録しても残高は減りません。</p>
          <ExpenseForm onAdded={load} />

          <h2 className="budget-heading">今月の記録</h2>
          {expenses.length === 0 ? (
            <p className="muted">まだ記録はありません</p>
          ) : (
            <ul className="expense-list">
              {expenses.map((expense) => (
                <li key={expense.id} className="expense-item">
                  <span>
                    {CATEGORY_LABELS[expense.category]}
                    <span className="expense-item__date">{expense.spentOn.slice(5).replace('-', '/')}</span>
                  </span>
                  <span className="expense-item__amount">{formatYen(expense.amount)}</span>
                  <button
                    type="button"
                    className="expense-item__delete"
                    disabled={deletingId !== null}
                    aria-label={`${CATEGORY_LABELS[expense.category]} ${formatYen(expense.amount)} の記録を削除`}
                    onClick={() => handleDelete(expense.id)}
                  >
                    削除
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
