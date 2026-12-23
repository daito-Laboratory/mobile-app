import Avatar from '../../components/Avatar.jsx'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 履歴の1行（送った / 受け取った、相手、グループ名、日時、金額）。グループ名は、グループの割り勘の送金にだけ出す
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
        {transaction.groupName && <span className="transaction-group">{transaction.groupName}</span>}
        <time className="transaction-date" dateTime={transaction.createdAt}>
          {dateTimeFormatter.format(new Date(transaction.createdAt))}
        </time>
      </div>
      <span className={sent ? 'transaction-amount sent' : 'transaction-amount received'}>
        {sent ? '-' : '+'}{Number(transaction.amount).toLocaleString('ja-JP')}円
      </span>
    </li>
  )
}
