// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { Link, Navigate, useLocation } from 'react-router-dom'
import { formatDateTime, formatYen } from '../../utils/format.js'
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
      <p className="done-message">
        {result.receiver.displayName} さんに {formatYen(result.amount)} を送金しました
      </p>

      <dl className="summary">
        <div>
          <dt>送金先</dt>
          <dd>
            {result.receiver.displayName}
            <span className="muted"> @{result.receiver.userCode}</span>
          </dd>
        </div>
        <div>
          <dt>金額</dt>
          <dd>{formatYen(result.amount)}</dd>
        </div>
        <div>
          <dt>日時</dt>
          <dd>{formatDateTime(result.createdAt)}</dd>
        </div>
        <div>
          <dt>送金後の残高</dt>
          <dd>{formatYen(result.balance)}</dd>
        </div>
      </dl>

      <Link className="button" to="/">
        ホームに戻る
      </Link>
      <Link className="button button-outline" to="/transfer">
        続けて送金する
      </Link>
    </section>
  )
}
