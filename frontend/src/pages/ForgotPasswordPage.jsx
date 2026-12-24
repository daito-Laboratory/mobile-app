import { useState } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../api/authApi.js'
import PageHeader from '../components/PageHeader.jsx'
import UserField from '../components/UserField.jsx'
import { validatePhoneNumber } from '../utils/userValidation.js'
import './UserSettings.css'

// パスワードを忘れたとき：電話番号を入れると、再設定のリンクが SMS で届く（仕様: docs/user-settings.md の「パスワードの再設定」）
// 登録されていない番号でも、同じ「送りました」を出す（その番号が登録されているかを知られないように）
export default function ForgotPasswordPage() {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false) // 二重送信防止
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const phoneError = validatePhoneNumber(phoneNumber)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (phoneError || sending) return
    setSending(true)
    setError('')
    try {
      await requestPasswordReset(phoneNumber.trim())
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="page">
      <PageHeader title="パスワードの再設定" backTo="/login" backLabel="ログインに戻る" />

      {sent ? (
        <>
          <p className="user-notice" role="status">
            登録されている電話番号なら、再設定のリンクを SMS で送りました。30分以内にリンクを開いてください
          </p>
          <div className="button-stack">
            <Link className="button" to="/demo-sms">
              お試し SMS を開く
            </Link>
            <Link className="button button-outline" to="/login">
              ログイン画面に戻る
            </Link>
          </div>
        </>
      ) : (
        <form className="user-form" onSubmit={handleSubmit} noValidate>
          <UserField
            label="登録した電話番号"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="例：09012345678"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            error={submitted ? phoneError : ''}
          />
          {error && (
            <p className="user-error" role="alert">
              {error}
            </p>
          )}
          <button className="button" type="submit" disabled={sending}>
            {sending ? '送信中…' : 'SMS を送る'}
          </button>
        </form>
      )}
    </section>
  )
}
