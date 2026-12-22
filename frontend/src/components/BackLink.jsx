import { Link } from 'react-router-dom'

// 画面のいちばん上（見出しの上）に置く「‹ 〇〇に戻る」。置く画面と戻り先の決まりは docs/design.md
export default function BackLink({ to = '/', children = 'ホームに戻る' }) {
  return (
    <Link className="back-link" to={to}>
      <span aria-hidden="true">‹</span> {children}
    </Link>
  )
}
