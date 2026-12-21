import { Link } from 'react-router-dom'

// 送金確認画面
export default function TransferConfirmPage() {
  return (
    <section className="page">
      <h1>送金確認</h1>
      <p className="placeholder">送金内容の確認をここに実装</p>
      <Link className="button" to="/transfer/complete">送金する</Link>
      <Link to="/transfer">戻る</Link>
    </section>
  )
}
