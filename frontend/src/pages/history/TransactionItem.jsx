import Avatar from '../../components/Avatar.jsx'
import { formatDateTime } from './formatDateTime.js'

// 履歴の1行（送った / 受け取った、相手、日時、金額）
export default function TransactionItem({ transaction }) {
  const sent = transaction.direction === 'SENT'
  return (
    <li className="transaction-item">
      <Avatar name={transaction.partnerName} userCode={transaction.partnerUserCode} />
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
        {sent ? '-' : '+'}{Number(transaction.amount).toLocaleString('ja-JP')}円
      </span>
    </li>
  )
}
