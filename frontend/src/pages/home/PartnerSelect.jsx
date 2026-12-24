import { useEffect, useRef, useState } from 'react'
import { Skeleton } from '../../components/Loading.jsx'
import UserLabel from '../../components/UserLabel.jsx'

// かんたん送金の相手選択（よく取引する相手のプルダウン）。選んだ相手はアイコン付きで出す
// partners: [{ userCode, displayName }]（未取得なら undefined）、failed: 取れなかったか、value: 選んでいる相手の users.user_code（なければ ''）
export default function PartnerSelect({ partners, failed, value, onChange }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const selected = partners?.find((p) => p.userCode === value)
  const empty = !partners?.length
  const placeholder = partners ? (empty ? '該当者なし' : '選んでください') : failed ? '取得できません' : <Skeleton width="6em" />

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
        よくやり取りする相手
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
          <UserLabel user={selected} />
        ) : (
          <span className="partner-picker__placeholder">{placeholder}</span>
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
                  <UserLabel user={p} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
