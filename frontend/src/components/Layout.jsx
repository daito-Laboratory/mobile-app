import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { usePendingRequests } from '../features/payment/usePendingRequests.js'
import CountBadge from './CountBadge.jsx'
import { HistoryIcon, HomeIcon, RequestIcon, SendIcon } from './TabIcons.jsx'

const tabs = [
  { to: '/', label: 'ホーム', icon: HomeIcon, end: true },
  { to: '/transfer', label: '送金', icon: SendIcon },
  { to: '/payment', label: '請求', icon: RequestIcon },
  { to: '/history', label: '履歴', icon: HistoryIcon },
]

// 下部タブを出す画面か。タブにある機能（送金・請求・履歴）は、その中の画面（送金の確認・完了、請求の個人・グループなど）にも出す。
// ホームから入る機能（残高・チャージ・設定・お知らせ）では出さない（docs/architecture.md の「画面の共通ルール」）
function isTabPage(pathname) {
  return tabs.some((tab) => pathname === tab.to || (!tab.end && pathname.startsWith(`${tab.to}/`)))
}

// 画面本体 + 下部タブ
export default function Layout() {
  const { pathname } = useLocation()
  const showTabBar = isTabPage(pathname)
  const paymentRequests = usePendingRequests(pathname)
  // 届いた請求は送金タブの画面で承認するので、件数も送金のアイコンに出す
  const counts = { '/transfer': paymentRequests.items.length }

  return (
    <div className="layout">
      <main className="layout-main">
        <Outlet context={{ paymentRequests }} />
      </main>
      {showTabBar && (
        <nav className="tab-bar">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
              aria-label={counts[tab.to] ? `${tab.label}（届いた請求 ${counts[tab.to]} 件）` : undefined}
            >
              <span className="tab-icon">
                <tab.icon />
                <CountBadge count={counts[tab.to]} />
              </span>
              <span>{tab.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
