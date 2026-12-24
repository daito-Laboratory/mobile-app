import { useId, useState } from 'react'
import './transfer.css'

const MEMO_LIMIT = 100

export default function MemoField({ value, onChange, disabled, sharedLink = false }) {
  const id = useId()
  const [expanded, setExpanded] = useState(Boolean(value))
  const [focusOnOpen] = useState(!value)

  if (!expanded) {
    return (
      <button type="button" className="transfer-add-memo" disabled={disabled} onClick={() => setExpanded(true)}>
        ＋ メモを追加
      </button>
    )
  }

  return (
    <div className="transfer-field">
      <label htmlFor={id}>相手に送るメモ</label>
      <input
        id={id}
        autoFocus={focusOnOpen}
        aria-describedby={id + '-hint'}
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder="例：昨日のランチ代"
        maxLength={MEMO_LIMIT}
        autoComplete="off"
        disabled={disabled}
      />
      <small id={id + '-hint'} className="transfer-memo-count">
        {sharedLink && 'リンクを開いた全員に表示されます。 '}
        {value.length}/{MEMO_LIMIT}
      </small>
    </div>
  )
}
