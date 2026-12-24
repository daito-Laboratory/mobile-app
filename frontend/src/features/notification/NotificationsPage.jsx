// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { SkeletonList } from '../../components/Loading.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchNotifications, markNotificationRead, markNotificationsWithoutLinkRead } from './notificationApi.js'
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

// 押すと進むお知らせの文。押して先を見たときに、そのお知らせを既読にする
function NotificationLink({ item, to, state, children }) {
  function read() {
    // 既読にできなくても先へは進めるので、失敗は画面に出さない（次に押したときにまた既読にする）
    if (!item.read) markNotificationRead(item.id).catch(() => {})
  }

  return (
    <Link className="notification-link" to={to} state={state} onClick={read}>
      {children}
      <span className="notification-arrow" aria-hidden="true">›</span>
    </Link>
  )
}

// お知らせ1件の文。未払いの請求は送金画面の「届いた請求」へ、グループに追加されたときはそのグループへ進む
function NotificationText({ item }) {
  if (item.type === 'GROUP_ADDED') {
    const text = `${item.sender.displayName} さんがグループ「${item.group.name}」に追加しました`
    // 退会したあとは開けないので、文だけにする
    if (!item.group.joined) return text
    return <NotificationLink item={item} to="/payment/groups" state={{ groupId: item.group.id }}>{text}</NotificationLink>
  }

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
    <NotificationLink item={item} to="/transfer" state={{ paymentRequestId: item.paymentRequest.id }}>{text}</NotificationLink>
  )
}

// お知らせ一覧画面。開いたら、押しても先へ進めないお知らせを既読にする。
// 先へ進めるもの（未払いの請求、参加中のグループ）は、押したときに既読にする。この画面では、開く前に未読だったものを目立たせたまま
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // 開発中は StrictMode で2回動く。1回目が既読にしたあとの一覧で「新着」が消えないよう、1回目の結果は使わない
    let ignore = false
    fetchNotifications()
      .then((items) => {
        if (ignore) return
        setNotifications(items)
        if (items.some((item) => !item.read)) {
          // 既読にできなくても一覧は見られるので、失敗は画面に出さない（次に開いたときにまた既読にする）
          markNotificationsWithoutLinkRead().catch(() => {})
        }
      })
      .catch((requestError) => { if (!ignore) setError(requestError.message) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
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
              <Avatar name={item.sender.displayName} userCode={item.sender.userCode} />
              <div className="notification-body">
                {!item.read && <span className="notification-new">新着</span>}
                <p className="notification-text">
                  <NotificationText item={item} />
                </p>
                {item.memo && <p className="notification-memo">{item.memo}</p>}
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
