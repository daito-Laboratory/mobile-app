import { NavLink, Outlet } from 'react-router-dom'
import { HistoryIcon, HomeIcon, RequestIcon, SendIcon, SettingsIcon } from './TabIcons.jsx'

const tabs = [
  { to: '/', label: 'ホーム', icon: HomeIcon, end: true },
  { to: '/transfer', label: '送金', icon: SendIcon },
  { to: '/payment', label: '請求', icon: RequestIcon },
  { to: '/history', label: '履歴', icon: HistoryIcon },
  { to: '/settings', label: '設定', icon: SettingsIcon },
]

// 画面本体 + 下部タブ
export default function Layout() {
  return (
    <div className="layout">
      <main className="layout-main">
        <Outlet />
      </main>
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
    </div>
  )
}
