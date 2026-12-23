import { useId, useState } from 'react'

// 目のマーク。今の状態を表す（斜線あり＝隠れている、斜線なし＝見えている）
function EyeIcon({ slashed }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {slashed && <path d="M4 4l16 16" />}
    </svg>
  )
}

// ユーザー設定の入力欄（ラベル + 入力 + 補足 + エラー）
// パスワード欄は、はじめは文字を隠し、右の目のボタンで表示と非表示を切り替える
export default function UserField({ label, hint, error, type, ...inputProps }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="user-field">
      <label htmlFor={id}>{label}</label>
      <div className="user-input">
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          {...inputProps}
          // 表示中も、スマホのキーボードが先頭を大文字にしたり、つづりを直したりしないようにする
          {...(isPassword && { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false })}
        />
        {isPassword && (
          // ボタンの名前に「パスワード」を入れない（入力欄のラベルと区別できなくなるため）
          <button
            className="user-reveal"
            type="button"
            aria-label={visible ? '入力した文字を隠す' : '入力した文字を表示'}
            onClick={() => setVisible((v) => !v)}
          >
            <EyeIcon slashed={!visible} />
          </button>
        )}
      </div>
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
