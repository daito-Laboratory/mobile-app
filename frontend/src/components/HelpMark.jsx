import { useRef } from 'react'

// 「？」のヘルプマーク。押すと、画面の中央に小さい枠で説明を出す（説明の見せ方は、この部品にそろえる）
// 説明したい見出しやラベルのすぐ右に置く。topic は何の説明か（例：請求リンク）、children は説明の文
export default function HelpMark({ topic, children }) {
  const dialogRef = useRef(null)
  const close = () => dialogRef.current.close()

  return (
    <>
      <button
        type="button"
        className="help-mark"
        aria-label={`${topic}の説明`}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current.showModal()}
      >
        <span className="help-mark-icon" aria-hidden="true">
          ?
        </span>
      </button>
      {/* 枠の外（dialog そのもの）を押しても閉じる。中身は help-dialog-body が全面を覆っている */}
      <dialog
        ref={dialogRef}
        className="help-dialog"
        aria-label={`${topic}について`}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="help-dialog-body">
          <h2>{topic}について</h2>
          {children}
          <button type="button" className="button button-outline" onClick={close}>
            閉じる
          </button>
        </div>
      </dialog>
    </>
  )
}
