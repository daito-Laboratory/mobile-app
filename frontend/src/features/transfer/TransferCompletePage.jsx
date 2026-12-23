// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { Link, Navigate, useLocation } from 'react-router-dom'
import Complete from '../../components/Complete.jsx'
import { formatYen } from '../../utils/format.js'
import './transfer.css'

// 送金完了画面
export default function TransferCompletePage() {
  const result = useLocation().state // 送金 API の結果

  // URL を直接開いたときなど、結果がなければホームへ
  if (!result?.receiver) {
    return <Navigate to="/" replace />
  }

  return (
    <section className="page">
      <h1>送金完了</h1>
      <Complete
        amount={formatYen(result.amount)}
        message={`${result.receiver.displayName} さんに送金しました`}
        details={[
          { label: '日時', value: new Date(result.createdAt).toLocaleString('ja-JP') },
          { label: '送金後の残高', value: formatYen(result.balance) },
        ]}
      />

      <Link className="button" to="/">
        ホームへ戻る
      </Link>
      <Link to="/transfer">続けて送金する</Link>
    </section>
  )
}
