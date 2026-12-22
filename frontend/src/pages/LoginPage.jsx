import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api/authApi.js'
import UserField from '../components/UserField.jsx'
import { returnPath } from '../utils/returnTo.js'
import './UserSettings.css'

// ログイン画面
// ユーザーIDとパスワードが合っていなければ入れない（照合はバックエンド）。
export default function LoginPage() {
  const navigate = useNavigate()
  const { state } = useLocation() // 請求リンクから来たときは returnTo が入っている
  const [userCode, setUserCode] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false) // 二重送信防止
  const [error, setError] = useState('')

  const errors = {
    userCode: userCode === '' ? 'ユーザーIDを入力してください' : '',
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
      navigate(returnPath(state), { replace: true })
    } catch (err) {
      setError(err.message) // 例：ユーザーIDまたはパスワードが違います
      setPassword('') // やり直しやすいようにパスワードだけ消す。入力欄のエラーは出さない（サーバーのエラーだけを見せる）
      setSubmitted(false)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">送金アプリ</h1>
      <p className="auth-lead">ユーザーIDとパスワードでログイン</p>
      {state?.returnTo && <p className="auth-lead">請求が届いています。ログインか新規登録をすると、内容を確認して支払えます</p>}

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
        {error && (
          <p className="user-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit" disabled={sending}>
          {sending ? 'ログイン中…' : 'ログイン'}
        </button>
      </form>

      {state?.returnTo ? (
        <Link className="button button-outline" to="/signup" state={state}>
          はじめての方は新規登録
        </Link>
      ) : (
        <p className="auth-switch">
          はじめての方は <Link to="/signup">新規登録</Link>
        </p>
      )}
    </section>
  )
}
