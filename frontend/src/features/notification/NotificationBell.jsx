// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import CountBadge from '../../components/CountBadge.jsx'
import { useAutoRefresh } from '../../utils/useAutoRefresh.js'
import { fetchUnreadCount } from './notificationApi.js'
import './notification.css'

// ホームの右上に置くベル。未読があれば件数のバッジを出す
export default function NotificationBell() {
  const [unread, setUnread] = useState(0)

  const refresh = useCallback(() => {
    fetchUnreadCount()
      .then((data) => setUnread(data.count))
      // 件数が取れなくてもホームは使えるので、バッジを出さないだけにする
      .catch(() => setUnread(0))
  }, [])
  useAutoRefresh(refresh)

  const label = unread > 0 ? `お知らせ（未読 ${unread} 件）` : 'お知らせ'

  return (
    <Link to="/notifications" className="notification-bell" aria-label={label}>
      <BellIcon />
      <CountBadge count={unread} />
    </Link>
  )
}

function BellIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}
