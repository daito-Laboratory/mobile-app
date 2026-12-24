import Avatar from '../../components/Avatar.jsx'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 履歴の1行（送金 / 受け取り、相手、日時、金額）。グループの割り勘なら、相手の横にイベント名を出す
export default function TransactionItem({ transaction }) {
  const sent = transaction.direction === 'SENT'
  return (
    <li className="transaction-item">
      <Avatar name={transaction.partnerName} userCode={transaction.partnerUserCode} />
      <div className="transaction-details">
        <span className={sent ? 'transaction-direction sent' : 'transaction-direction received'}>
          {sent ? '送金' : '受け取り'}
        </span>
        <span className="transaction-who">
          <span className="transaction-partner">{transaction.partnerName}</span>
          {transaction.eventName && <span className="transaction-event">{transaction.eventName}</span>}
        </span>
        {transaction.memo && <span className="transaction-memo">メモ：{transaction.memo}</span>}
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
