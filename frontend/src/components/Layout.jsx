import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { HistoryIcon, HomeIcon, RequestIcon, SendIcon } from './TabIcons.jsx'

const tabs = [
  { to: '/', label: 'ホーム', icon: HomeIcon, end: true },
  { to: '/transfer', label: '送金', icon: SendIcon },
  { to: '/payment', label: '請求', icon: RequestIcon },
  { to: '/history', label: '履歴', icon: HistoryIcon },
]

// 下部タブを出す画面（タブを押した直後のメイン画面）。ここにない画面（詳細・設定など）ではタブを隠す
const tabPaths = tabs.map((tab) => tab.to)

// 画面本体 + 下部タブ
export default function Layout() {
  const { pathname } = useLocation()
  const showTabBar = tabPaths.includes(pathname)

  return (
    <div className="layout">
      <main className="layout-main">
        <Outlet />
      </main>
      {showTabBar && (
        <nav className="tab-bar">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
            >
              <span className="tab-icon">
                <tab.icon />
              </span>
              <span>{tab.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
