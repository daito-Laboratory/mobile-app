import NotificationBell from '../../features/notification/NotificationBell.jsx'

// ホームの上部（「〇〇 さん」と、お知らせボタン）。設定は画面下のタブから開く
export default function HomeHeader({ displayName }) {
  return (
    <header className="home-header">
      <p className="home-greeting">{displayName} さん</p>
      <div className="home-header-actions">
        <NotificationBell />
      </div>
    </header>
  )
}
