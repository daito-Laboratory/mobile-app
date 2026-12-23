import { Link } from 'react-router-dom'

const arrow = (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path
      d="M15 5l-7 7 7 7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

// 画面の見出し。左に「‹」の矢印を置き、押すと backTo の画面へ戻る（戻り方の見せ方は、この部品にそろえる）
// 同じ画面の中で一つ前の段階に戻るときは、backTo の代わりに onBack を渡す（例：送金先を選び直す）
// children：見出しのすぐ右に置くもの（「？」のヘルプマーク）
export default function PageHeader({ title, backTo = '/', backLabel = 'ホームに戻る', onBack, children }) {
  return (
    <div className="page-header">
      {onBack ? (
        <button className="back-arrow" type="button" aria-label={backLabel} onClick={onBack}>
          {arrow}
        </button>
      ) : (
        <Link className="back-arrow" to={backTo} aria-label={backLabel}>
          {arrow}
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </div>
  )
}
