import { Link } from 'react-router-dom'

// 画面の見出し。左に「‹」の矢印を置き、押すと backTo の画面へ戻る（戻り方の見せ方は、この部品にそろえる）
// children：見出しのすぐ右に置くもの（「？」のヘルプマーク）
export default function PageHeader({ title, backTo = '/', backLabel = 'ホームに戻る', children }) {
  return (
    <div className="page-header">
      <Link className="back-arrow" to={backTo} aria-label={backLabel}>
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
      </Link>
      <h1>{title}</h1>
      {children}
    </div>
  )
}
