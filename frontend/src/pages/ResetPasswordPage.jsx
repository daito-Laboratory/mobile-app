import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../api/authApi.js'
import PageHeader from '../components/PageHeader.jsx'
import UserField from '../components/UserField.jsx'
import { PASSWORD_MIN, validatePassword, validatePasswordConfirm } from '../utils/userValidation.js'
import './UserSettings.css'

// SMS のリンクから開く画面：新しいパスワードを決める（仕様: docs/user-settings.md の「パスワードの再設定」）
// リンクは30分で切れて、1回しか使えない。終わったら、ログイン画面で新しいパスワードを使ってログインしてもらう
export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [form, setForm] = useState({ password: '', passwordConfirm: '' })
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false) // 二重送信防止
  const [error, setError] = useState('')

  const errors = {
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
      await resetPassword(token, form.password)
      navigate('/login', {
        replace: true,
        state: { notice: 'パスワードを再設定しました。新しいパスワードでログインしてください' },
      })
    } catch (err) {
      setError(err.message) // 例：このリンクは使えません。期限が切れたか、すでに使われています…
      setSending(false)
    }
  }

  return (
    <section className="page">
      <PageHeader title="パスワードの再設定" backTo="/login" backLabel="ログインに戻る" />

      {token === '' ? (
        <p className="user-error" role="alert">
          リンクが正しくありません。SMS のリンクを、もう一度開いてください
        </p>
      ) : (
        <form className="user-form" onSubmit={handleSubmit} noValidate>
          <UserField
            label="新しいパスワード"
            type="password"
            autoComplete="new-password"
            hint={`${PASSWORD_MIN}文字以上`}
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            error={submitted ? errors.password : ''}
          />
          <UserField
            label="新しいパスワード（確認）"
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
            {sending ? '再設定中…' : 'パスワードを再設定する'}
          </button>
        </form>
      )}

      {(token === '' || error) && (
        <p className="auth-switch">
          <Link to="/password/forgot">SMS をもう一度送る</Link>
        </p>
      )}
    </section>
  )
}
