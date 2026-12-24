// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { SkeletonList } from '../../components/Loading.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchNotifications, markNotificationRead } from './notificationApi.js'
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

function NotificationText({ item }) {
  const name = item.sender.displayName
  if (item.group) return `${name} さんがグループ「${item.group.name}」に追加しました`
  const amount = formatYen(item.amount)
  if (item.type === 'PAYMENT_REQUESTED') {
    return <>{name} さんから {amount} の請求{item.paymentRequest.paid && <span className="notification-paid"> 支払い済み</span>}</>
  }
  return `${name} さんから${item.paymentRequest ? '請求分の' : ''} ${amount} を受け取りました`
}

function NotificationDetail({ item, onClose, readError, retry }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className="notification-detail" aria-labelledby="notice-title" onCancel={onClose}>
      <header>
        <Avatar name={item.sender.displayName} userCode={item.sender.userCode} />
        <div>
          <h2 id="notice-title">{item.sender.displayName}</h2>
          <time className="notification-date" dateTime={item.createdAt}>
            {dateTimeFormatter.format(new Date(item.createdAt))}
          </time>
        </div>
      </header>
      <p className="notification-text"><NotificationText item={item} /></p>
      {item.memo && (
        <div className="notification-memo">
          <strong>{item.type === 'PAYMENT_REQUESTED' ? '請求メモ' : '送金メモ'}</strong>
          <p dir="auto">{item.memo}</p>
        </div>
      )}
      {readError && (
        <p role="alert" className="error">
          既読にできませんでした。
          <button type="button" onClick={retry}>再試行</button>
        </p>
      )}
      {item.type === 'PAYMENT_REQUESTED' && !item.paymentRequest.paid && (
        <Link className="button" to="/transfer" state={{ paymentRequestId: item.paymentRequest.id }}>請求を確認する</Link>
      )}
      {item.group?.joined && (
        <Link className="button" to="/payment/groups" state={{ groupId: item.group.id }}>グループを開く</Link>
      )}
      <button className="button button-light button-outline" type="button" onClick={onClose}>閉じる</button>
    </dialog>
  )
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [readError, setReadError] = useState(false)
  const active = notifications.find(item => item.id === selected)

  useEffect(() => {
    let ignore = false
    fetchNotifications()
      .then(items => { if (!ignore) setNotifications(items) })
      .catch(err => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [])

  // 詳細を開いた1件だけを既読にする。閉じても保存は続ける。
  async function open(item) {
    setSelected(item.id)
    setReadError(false)
    if (item.read) return
    try {
      await markNotificationRead(item.id)
      setNotifications(items => items.map(row => row.id === item.id ? { ...row, read: true } : row))
    } catch {
      setReadError(item.id)
    }
  }

  return (
    <section className="page">
      <PageHeader title="お知らせ" />
      {loading && <SkeletonList />}
      {error && <p className="history-message history-error" role="alert">{error}</p>}
      {!loading && !error && notifications.length === 0 && (
        <p className="history-message">お知らせはありません</p>
      )}
      {notifications.length > 0 && (
        <ul className="notification-list">
          {notifications.map(item => (
            <li key={item.id} className={item.read ? 'notification-item' : 'notification-item unread'}>
              <button type="button" className="notification-open" aria-haspopup="dialog" onClick={() => open(item)}>
                <Avatar name={item.sender.displayName} userCode={item.sender.userCode} />
                <span className="notification-body">
                  {!item.read && <span className="notification-new">新着</span>}
                  <span className="notification-text"><NotificationText item={item} /></span>
                  <time className="notification-date" dateTime={item.createdAt}>
                    {dateTimeFormatter.format(new Date(item.createdAt))}
                  </time>
                </span>
                <span className="notification-arrow" aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {active && (
        <NotificationDetail item={active} onClose={() => setSelected(null)}
          readError={readError === active.id && !active.read} retry={() => open(active)} />
      )}
    </section>
  )
}
