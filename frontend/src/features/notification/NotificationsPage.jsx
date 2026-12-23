// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { SkeletonList } from '../../components/Loading.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchNotifications, markAllNotificationsRead } from './notificationApi.js'
import './notification.css'
import PageHeader from '../../components/PageHeader.jsx'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// お知らせ1件の文。未払いの請求は、押すと送金画面の「届いた請求」へ進む
function NotificationText({ item }) {
  const from = `${item.sender.displayName} さんから ${formatYen(item.amount)}`
  if (!item.paymentRequest) return `${from} を受け取りました`

  // 自分の請求が支払われたとき（送金の受け取りと1件にまとめている）
  if (item.type === 'TRANSFER_RECEIVED') {
    return `${item.sender.displayName} さんから請求分の ${formatYen(item.amount)} を受け取りました`
  }

  const text = `${from} の請求`
  if (item.paymentRequest.paid) {
    return <>{text} <span className="notification-paid">支払い済み</span></>
  }
  return (
    <Link className="notification-link" to="/transfer" state={{ paymentRequestId: item.paymentRequest.id }}>
      {text}
      <span className="notification-arrow" aria-hidden="true">›</span>
    </Link>
  )
}

// お知らせ一覧画面。開いたら未読をすべて既読にする（この画面では、開く前に未読だったものを目立たせたまま）
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchNotifications()
      .then((items) => {
        setNotifications(items)
        if (items.some((item) => !item.read)) {
          // 既読にできなくても一覧は見られるので、失敗は画面に出さない（次に開いたときにまた既読にする）
          markAllNotificationsRead().catch(() => {})
        }
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="page">
      <PageHeader title="お知らせ" />
      {loading && <SkeletonList />}
      {!loading && error && <p className="history-message history-error" role="alert">{error}</p>}
      {!loading && !error && notifications.length === 0 && (
        <p className="history-message">お知らせはありません</p>
      )}
      {!loading && !error && notifications.length > 0 && (
        <ul className="notification-list">
          {notifications.map((item) => (
            <li key={item.id} className={item.read ? 'notification-item' : 'notification-item unread'}>
              <Avatar name={item.sender.displayName} />
              <div className="notification-body">
                {!item.read && <span className="notification-new">新着</span>}
                <p className="notification-text">
                  <NotificationText item={item} />
                </p>
                <time className="notification-date" dateTime={item.createdAt}>
                  {dateTimeFormatter.format(new Date(item.createdAt))}
                </time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
