import { formatDateTime, formatYen } from '../../utils/format.js'

// 履歴の1行（送った / 受け取った、相手、日時、金額）
export default function TransactionItem({ transaction }) {
  const sent = transaction.direction === 'SENT'
  return (
    <li className="transaction-item">
      <div className="transaction-details">
        <span className={sent ? 'transaction-direction sent' : 'transaction-direction received'}>
          {sent ? '送った' : '受け取った'}
        </span>
        <span className="transaction-partner">{transaction.partnerName}</span>
        <time className="transaction-date" dateTime={transaction.createdAt}>
          {formatDateTime(transaction.createdAt)}
        </time>
      </div>
      <span className={sent ? 'transaction-amount sent' : 'transaction-amount received'}>
        {sent ? '-' : '+'}{formatYen(transaction.amount)}
      </span>
    </li>
  )
}
