// 送金・個人への請求・グループへの招待で使う共通の部品 仕様: docs/contacts.md
import { useId, useState } from 'react'
import './contacts.css'

// はじめに並べる人数（4人 × 2段）。残りは「ほかの人も表示する」で出す
const INITIAL_COUNT = 8

/**
 * 相手を名前とアイコンで並べ、押して選ぶ。もう一度押すと onSelect が同じ人で呼ばれるので、呼ぶ側で解除する。
 * 並べる人がいないとき（はじめて使う人など）は何も出さず、これまでどおりIDの入力だけになる。
 *
 * @param {Object} props
 * @param {string} props.label 見出し（例：送金する相手を選ぶ）
 * @param {{ userCode: string, displayName: string }[]} props.contacts useContacts の一覧
 * @param {string[]} props.selectedCodes 選んでいる人の userCode
 * @param {(contact: { userCode: string, displayName: string }) => void} props.onSelect
 * @param {boolean} [props.disabled]
 */
export default function ContactPicker({ label, contacts, selectedCodes, onSelect, disabled = false }) {
  const labelId = useId()
  const [showAll, setShowAll] = useState(false)
  if (contacts.length === 0) return null

  const visible = showAll
    ? contacts
    : contacts.filter((c, i) => i < INITIAL_COUNT || selectedCodes.includes(c.userCode))

  return (
    <div className="contact-picker" role="group" aria-labelledby={labelId}>
      <p className="contact-picker__label" id={labelId}>{label}</p>
      <ul className="contact-picker__list">
        {visible.map((contact) => {
          const selected = selectedCodes.includes(contact.userCode)
          return (
            <li key={contact.userCode}>
              <button type="button" className="contact" aria-pressed={selected} disabled={disabled}
                onClick={() => onSelect(contact)}>
                <span className="contact__avatar" aria-hidden="true">
                  {/* 絵文字などが途中で切れないよう、文字単位で1文字目を取る */}
                  {selected ? '✓' : [...contact.displayName][0]}
                </span>
                <span className="contact__name">{contact.displayName}</span>
                <span className="contact__code">@{contact.userCode}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {visible.length < contacts.length && (
        <button type="button" className="contact-picker__more" onClick={() => setShowAll(true)}>
          ほかの人も表示する（あと{contacts.length - visible.length}人）
        </button>
      )}
      <p className="contact-picker__hint">ここにいない人は、下にユーザーIDを入力します。</p>
    </div>
  )
}
