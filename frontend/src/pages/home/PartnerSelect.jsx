import { useEffect, useRef, useState } from 'react'

// 相手1人分の表示（頭文字のアイコン・表示名・ユーザーID）
function PartnerCard({ partner }) {
  return (
    <>
      <span className="partner__avatar" aria-hidden="true">
        {partner.displayName.charAt(0)}
      </span>
      <span className="partner__text">
        <span className="partner__name">{partner.displayName}</span>
        <span className="partner__code">@{partner.userCode}</span>
      </span>
    </>
  )
}

// かんたん送金の相手選択（よく取引する相手のプルダウン）。選んだ相手はアイコン付きで出す
// partners: [{ userCode, displayName }]、value: 選んでいる相手の users.user_code（なければ ''）
export default function PartnerSelect({ partners, value, onChange }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const selected = partners.find((p) => p.userCode === value)
  const empty = partners.length === 0

  // 開いているときは、外を押すか Esc で閉じる
  useEffect(() => {
    if (!open) return undefined
    const closeOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const closeOnEscape = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const choose = (code) => {
    onChange(code)
    setOpen(false)
  }

  return (
    <div className="partner-picker" ref={rootRef}>
      <span id="quick-partner-label" className="field-label">
        相手
      </span>
      <button
        id="quick-partner"
        type="button"
        className={'partner partner-picker__trigger' + (selected ? ' is-selected' : '')}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="quick-partner-label quick-partner"
        disabled={empty}
        onClick={() => setOpen((o) => !o)}
      >
        {selected ? (
          <PartnerCard partner={selected} />
        ) : (
          <span className="partner-picker__placeholder">{empty ? 'まだ取引がありません' : '選んでください'}</span>
        )}
      </button>

      {open && (
        <ul className="partner-picker__list" role="listbox" aria-labelledby="quick-partner-label">
          {partners.map((p) => {
            const isSelected = p.userCode === value
            return (
              <li key={p.userCode}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={'partner' + (isSelected ? ' is-selected' : '')}
                  onClick={() => choose(isSelected ? '' : p.userCode)}
                >
                  <PartnerCard partner={p} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
