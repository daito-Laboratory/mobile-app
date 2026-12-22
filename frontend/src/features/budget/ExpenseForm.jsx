// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useState } from 'react'
import { addExpense } from './budgetApi.js'
import { amountError } from './amountError.js'
import { CATEGORY_LABELS } from './categories.js'

// 日本時間の今日（「2026-12-22」の形）
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date())
}

// 買い物・その他の支出の記録。記録できたら onAdded を呼ぶ
export default function ExpenseForm({ onAdded }) {
  const [category, setCategory] = useState('SHOPPING')
  const [amount, setAmount] = useState('')
  const [spentOn, setSpentOn] = useState(today)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const inputError = amountError(amount)

  async function handleSubmit(e) {
    e.preventDefault()
    if (amount === '' || inputError || !spentOn || sending) return
    setSending(true) // 二重に記録しないよう、送信中はボタンを押せなくする
    setError('')
    try {
      await addExpense({ category, amount: Number(amount), spentOn })
      setAmount('')
      onAdded()
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="budget-form" onSubmit={handleSubmit}>
      <fieldset className="budget-category">
        <legend>種類</legend>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <label key={key} className="budget-category__item">
            <input
              type="radio"
              name="category"
              value={key}
              checked={category === key}
              onChange={() => setCategory(key)}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="field">
        金額（円）
        <input
          type="number"
          inputMode="numeric"
          placeholder="例：1200"
          value={amount}
          aria-invalid={!!inputError}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      {inputError && <p className="error">{inputError}</p>}
      <label className="field">
        使った日（今月分のみ）
        <input
          type="date"
          min={`${today().slice(0, 7)}-01`}
          max={today()}
          value={spentOn}
          onChange={(e) => setSpentOn(e.target.value)}
        />
      </label>
      {error && <p className="error">{error}</p>}
      <button
        className="button button-outline"
        type="submit"
        disabled={amount === '' || !!inputError || !spentOn || sending}
      >
        {sending ? '記録中…' : '記録する'}
      </button>
    </form>
  )
}
