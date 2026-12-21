import { useId } from 'react'

// ユーザー設定の入力欄（ラベル + 入力 + 補足 + エラー）
export default function UserField({ label, hint, error, ...inputProps }) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="user-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={error ? 'true' : 'false'} aria-describedby={describedBy} {...inputProps} />
      {hint && (
        <p id={hintId} className="user-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="user-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
