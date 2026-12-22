import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'ホーム', end: true },
  { to: '/transfer', label: '送金' },
  { to: '/payment', label: '請求' },
  { to: '/history', label: '履歴' },
  { to: '/settings', label: '設定' },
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
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
