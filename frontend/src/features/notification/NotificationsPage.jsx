// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatYen } from '../../utils/format.js'
import { fetchNotifications, markAllNotificationsRead } from './notificationApi.js'
import './notification.css'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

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
      <h1>お知らせ</h1>
      <Link className="history-back" to="/">← ホームに戻る</Link>
      {loading && <p className="history-message">お知らせを読み込み中...</p>}
      {!loading && error && <p className="history-message history-error" role="alert">{error}</p>}
      {!loading && !error && notifications.length === 0 && (
        <p className="history-message">お知らせはありません</p>
      )}
      {!loading && !error && notifications.length > 0 && (
        <ul className="notification-list">
          {notifications.map((item) => (
            <li key={item.id} className={item.read ? 'notification-item' : 'notification-item unread'}>
              {!item.read && <span className="notification-new">新着</span>}
              <p className="notification-text">
                {item.sender.displayName} さんから {formatYen(item.amount)} を受け取りました
              </p>
              <time className="notification-date" dateTime={item.createdAt}>
                {dateTimeFormatter.format(new Date(item.createdAt))}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
