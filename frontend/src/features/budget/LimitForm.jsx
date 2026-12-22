// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { useState } from 'react'
import { updateBudgetLimit } from './budgetApi.js'
import { amountError } from './amountError.js'

// 月の上限の設定・変更。保存できたら onSaved に変更後の内容を渡す
export default function LimitForm({ monthlyLimit, onSaved }) {
  const [value, setValue] = useState(monthlyLimit === null ? '' : String(monthlyLimit))
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [sending, setSending] = useState(false)
  const inputError = amountError(value)

  async function handleSubmit(e) {
    e.preventDefault()
    if (value === '' || inputError || sending) return
    setSending(true)
    setError('')
    try {
      onSaved(await updateBudgetLimit(Number(value)))
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <form className="budget-form" onSubmit={handleSubmit}>
      <label className="field">
        1か月の上限（円）
        <input
          type="number"
          inputMode="numeric"
          placeholder="例：30000"
          value={value}
          aria-invalid={!!inputError}
          onChange={(e) => {
            setValue(e.target.value)
            setSaved(false)
          }}
        />
      </label>
      {inputError && <p className="error">{inputError}</p>}
      {error && <p className="error">{error}</p>}
      {saved && (
        <p className="muted" role="status">
          上限を保存しました
        </p>
      )}
      <button className="button" type="submit" disabled={value === '' || !!inputError || sending}>
        {sending ? '保存中…' : monthlyLimit === null ? '上限を設定する' : '上限を変更する'}
      </button>
    </form>
  )
}
