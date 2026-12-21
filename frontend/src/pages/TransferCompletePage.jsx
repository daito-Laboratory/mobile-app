import { Link } from 'react-router-dom'

// 送金完了画面
export default function TransferCompletePage() {
  return (
    <section className="page">
      <h1>送金完了</h1>
      <p className="placeholder">送金完了メッセージをここに実装</p>
      <Link className="button" to="/">ホームへ</Link>
    </section>
  )
}
