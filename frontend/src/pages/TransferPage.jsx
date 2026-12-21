import { Link } from 'react-router-dom'

// 送金画面
export default function TransferPage() {
  return (
    <section className="page">
      <h1>送金</h1>
      <p className="placeholder">相手のユーザーIDと金額の入力をここに実装</p>
      <Link className="button" to="/transfer/confirm">確認へ</Link>
    </section>
  )
}
