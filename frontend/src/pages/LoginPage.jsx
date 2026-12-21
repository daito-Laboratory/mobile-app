import { Link } from 'react-router-dom'

// ログイン画面
export default function LoginPage() {
  return (
    <section className="page">
      <h1>ログイン</h1>
      <p className="placeholder">ユーザーID・パスワード入力をここに実装</p>
      <Link className="button" to="/">ログイン</Link>
      <Link to="/signup">新規登録はこちら</Link>
    </section>
  )
}
