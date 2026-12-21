import { Link } from 'react-router-dom'

// 新規登録画面
export default function SignupPage() {
  return (
    <section className="page">
      <h1>新規登録</h1>
      <p className="placeholder">ユーザーID・表示名・パスワード入力をここに実装</p>
      <Link className="button" to="/">登録する</Link>
      <Link to="/login">ログインに戻る</Link>
    </section>
  )
}
