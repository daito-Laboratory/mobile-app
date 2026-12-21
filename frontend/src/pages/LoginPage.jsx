import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserField from '../components/UserField.jsx'
import './UserSettings.css'

// ログイン画面
// ※ 今は画面遷移だけ。入力があればログインできたことにしてホームへ進む（認証は未実装）
export default function LoginPage() {
  const navigate = useNavigate()
  const [userCode, setUserCode] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const errors = {
    userCode: userCode === '' ? 'ユーザーIDを入力してください' : '',
    password: password === '' ? 'パスワードを入力してください' : '',
  }
  const hasError = Object.values(errors).some(Boolean)

  function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasError) return
    navigate('/', { replace: true })
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">送金アプリ</h1>
      <p className="auth-lead">ユーザーIDとパスワードでログイン</p>

      <form className="user-form" onSubmit={handleSubmit} noValidate>
        <UserField
          label="ユーザーID"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="例：alice"
          value={userCode}
          onChange={(e) => setUserCode(e.target.value.trim())}
          error={submitted ? errors.userCode : ''}
        />
        <UserField
          label="パスワード"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={submitted ? errors.password : ''}
        />
        <button className="button" type="submit">
          ログイン
        </button>
      </form>

      <p className="auth-switch">
        はじめての方は <Link to="/signup">新規登録</Link>
      </p>
    </section>
  )
}
