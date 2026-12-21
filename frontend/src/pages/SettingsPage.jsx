import { Link } from 'react-router-dom'

// 設定画面
export default function SettingsPage() {
  return (
    <section className="page">
      <h1>設定</h1>
      <p className="placeholder">プロフィール確認・編集、ログアウトをここに実装</p>
      <Link to="/login">ログアウト</Link>
    </section>
  )
}
