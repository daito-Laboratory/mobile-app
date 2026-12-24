import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api/authApi.js'
import UserField from '../components/UserField.jsx'
import { nextPath } from '../utils/redirect.js'
import './UserSettings.css'

// ログイン画面
// ユーザーIDか電話番号と、パスワードが合っていなければ入れない（照合はバックエンド）。
// 請求リンクから来たときは、ログインのあとに請求の画面へ戻す。
export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const next = nextPath(location.state) // 請求リンクから来たときの戻り先
  const notice = typeof location.state?.notice === 'string' ? location.state.notice : '' // パスワードを再設定したあとなど
  const [userCode, setUserCode] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false) // 二重送信防止
  const [error, setError] = useState('')

  const errors = {
    userCode: userCode === '' ? 'ユーザーIDか電話番号を入力してください' : '',
    password: password === '' ? 'パスワードを入力してください' : '',
  }
  const hasError = Object.values(errors).some(Boolean)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasError || sending) return
    setSending(true)
    setError('')
    try {
      await login(userCode, password)
      navigate(next ?? '/', { replace: true })
    } catch (err) {
      setError(err.message) // 例：ユーザーID（電話番号）またはパスワードが違います
      setPassword('') // やり直しやすいようにパスワードだけ消す。入力欄のエラーは出さない（サーバーのエラーだけを見せる）
      setSubmitted(false)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">送金アプリ</h1>
      {/* 請求リンクから来た人にだけ、ログインのあとに進む先を知らせる */}
      {next && <p className="auth-lead">ログインすると、届いた請求の画面に進みます</p>}

      {notice && (
        <p className="user-notice" role="status">
          {notice}
        </p>
      )}

      <form className="user-form" onSubmit={handleSubmit} noValidate>
        <UserField
          label="ユーザーIDまたは電話番号"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="例：k9bwjr4y"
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
        {error && (
          <p className="user-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit" disabled={sending}>
          {sending ? 'ログイン中…' : 'ログイン'}
        </button>
      </form>

      <p className="auth-switch">
        <Link to="/password/forgot">パスワードを忘れた方</Link>
      </p>
      <p className="auth-switch">
        はじめての方は <Link to="/signup" state={location.state}>新規登録</Link>
      </p>
    </section>
  )
}
