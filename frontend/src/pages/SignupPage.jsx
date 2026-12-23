import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { signup } from '../api/authApi.js'
import UserField from '../components/UserField.jsx'
import { nextPath } from '../utils/redirect.js'
import {
  DISPLAY_NAME_MAX,
  PASSWORD_MIN,
  validateDisplayName,
  validatePassword,
  validatePasswordConfirm,
  validatePhoneNumber,
} from '../utils/userValidation.js'
import './UserSettings.css'

// 新規登録画面
// 表示名・電話番号・パスワードを入力し、ユーザーIDはバックエンドが自動で発行する。登録後に画面で知らせる（そのままログイン済みになる）。
// 請求リンクから来たときは、登録のあとに請求の画面へ進む。
export default function SignupPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const next = nextPath(location.state) // 請求リンクから来たときの戻り先
  const [form, setForm] = useState({ displayName: '', phoneNumber: '', password: '', passwordConfirm: '' })
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false) // 二重送信防止
  const [error, setError] = useState('')
  const [userCode, setUserCode] = useState('') // 発行されたユーザーID。空なら登録前
  const [copied, setCopied] = useState(false)

  const errors = {
    displayName: validateDisplayName(form.displayName),
    phoneNumber: validatePhoneNumber(form.phoneNumber),
    password: validatePassword(form.password),
    passwordConfirm: validatePasswordConfirm(form.password, form.passwordConfirm),
  }
  const hasError = Object.values(errors).some(Boolean)

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasError || sending) return
    setSending(true)
    setError('')
    try {
      const user = await signup(form.displayName.trim(), form.phoneNumber.trim(), form.password)
      setUserCode(user.userCode)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  function handleCopy() {
    navigator.clipboard
      ?.writeText(userCode)
      .then(() => setCopied(true))
      .catch(() => {}) // コピーできなくても、画面に出ているIDを控えられるので何もしない
  }

  // 登録完了：発行したユーザーIDを知らせる（ログインと送金相手探しで使うため）
  if (userCode) {
    return (
      <section className="page auth-page">
        <h1 className="auth-title">登録できました</h1>
        <p className="auth-lead">あなたのユーザーIDはこちらです</p>

        <div className="created-id">
          <p className="created-id-value" aria-label="あなたのユーザーID">
            {userCode}
          </p>
          <button className="button button-outline" type="button" onClick={handleCopy}>
            {copied ? 'コピーしました' : 'IDをコピー'}
          </button>
        </div>

        <ul className="created-id-notes">
          <li>ログインは、このIDか電話番号でできます。メモしておいてください</li>
          <li>送金してもらうときは、相手にこのIDを伝えてください</li>
          <li>ユーザーIDは、あとから変更できません</li>
        </ul>

        <button className="button" type="button" onClick={() => navigate(next ?? '/', { replace: true })}>
          {next ? '請求の画面へ進む' : 'はじめる'}
        </button>
      </section>
    )
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">新規登録</h1>
      {next && (
        <p className="auth-lead" role="status">
          請求が届いています。登録が済むと、請求の画面に進めます
        </p>
      )}

      <form className="user-form" onSubmit={handleSubmit} noValidate>
        <UserField
          label="表示名"
          type="text"
          autoComplete="nickname"
          maxLength={DISPLAY_NAME_MAX}
          placeholder="例：アリス"
          hint="送金相手に表示される名前です"
          value={form.displayName}
          onChange={(e) => update('displayName', e.target.value)}
          error={submitted ? errors.displayName : ''}
        />
        <UserField
          label="電話番号"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="例：09012345678"
          hint="ほかの人には表示されません"
          value={form.phoneNumber}
          onChange={(e) => update('phoneNumber', e.target.value)}
          error={submitted ? errors.phoneNumber : ''}
        />
        <UserField
          label="パスワード"
          type="password"
          autoComplete="new-password"
          hint={`${PASSWORD_MIN}文字以上`}
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          error={submitted ? errors.password : ''}
        />
        <UserField
          label="パスワード（確認）"
          type="password"
          autoComplete="new-password"
          value={form.passwordConfirm}
          onChange={(e) => update('passwordConfirm', e.target.value)}
          error={submitted ? errors.passwordConfirm : ''}
        />
        {error && (
          <p className="user-error" role="alert">
            {error}
          </p>
        )}
        <button className="button" type="submit" disabled={sending}>
          {sending ? '登録中…' : '登録する'}
        </button>
      </form>

      <p className="auth-switch">
        アカウントをお持ちの方は <Link to="/login" state={location.state}>ログイン</Link>
      </p>
    </section>
  )
}
