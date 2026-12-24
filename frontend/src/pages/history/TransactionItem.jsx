import Avatar from '../../components/Avatar.jsx'
import { formatYen } from '../../utils/format.js'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 履歴の1行（送った / 受け取った、相手、日時、金額）
// グループの割り勘なら、相手の横にイベント名を出す。請求なら、金額の下に「支払い済み」か「未払い」を出す
// まだ払われていない請求は、お金が動いていないので「請求した / 請求された」と書き、金額に＋−を付けない
export default function TransactionItem({ transaction }) {
  const sent = transaction.direction === 'SENT'
  const unpaid = transaction.requestStatus === 'UNPAID'
  const color = unpaid ? '' : sent ? ' sent' : ' received'
  const amount = formatYen(transaction.amount)
  return (
    <li className="transaction-item">
      <Avatar name={transaction.partnerName} userCode={transaction.partnerUserCode} />
      <div className="transaction-details">
        <span className={`transaction-direction${color}`}>
          {unpaid ? (sent ? '請求された' : '請求した') : sent ? '送った' : '受け取った'}
        </span>
        <span className="transaction-who">
          <span className="transaction-partner">{transaction.partnerName}</span>
          {transaction.eventName && <span className="transaction-event">{transaction.eventName}</span>}
        </span>
        {transaction.createdAt && (
          <time className="transaction-date" dateTime={transaction.createdAt}>
            {dateTimeFormatter.format(new Date(transaction.createdAt))}
          </time>
        )}
      </div>
      <div className="transaction-result">
        <span className={`transaction-amount${color}`}>{unpaid ? amount : (sent ? '-' : '+') + amount}</span>
        {transaction.requestStatus && (
          <span className={'transaction-status' + (unpaid ? '' : ' is-paid')}>{unpaid ? '未払い' : '支払い済み'}</span>
        )}
      </div>
    </li>
  )
}
