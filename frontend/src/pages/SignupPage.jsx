import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserField from '../components/UserField.jsx'
import { generateUserCode } from '../utils/generateUserCode.js'
import {
  DISPLAY_NAME_MAX,
  PASSWORD_MIN,
  validateDisplayName,
  validatePassword,
  validatePasswordConfirm,
} from '../utils/userValidation.js'
import './UserSettings.css'

// 新規登録画面
// 表示名とパスワードだけ入力し、ユーザーIDは自動で発行して登録後に知らせる。
// ※ 今は画面遷移だけ。実際の登録・ID の発行は API ができたらバックエンドに任せる
export default function SignupPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ displayName: '', password: '', passwordConfirm: '' })
  const [submitted, setSubmitted] = useState(false)
  const [userCode, setUserCode] = useState('') // 発行されたユーザーID。空なら登録前
  const [copied, setCopied] = useState(false)

  const errors = {
    displayName: validateDisplayName(form.displayName),
    password: validatePassword(form.password),
    passwordConfirm: validatePasswordConfirm(form.password, form.passwordConfirm),
  }
  const hasError = Object.values(errors).some(Boolean)

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (hasError) return
    setUserCode(generateUserCode())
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
          <li>ログインするときに使います。メモしておいてください</li>
          <li>送金してもらうときは、相手にこのIDを伝えてください</li>
          <li>ユーザーIDは、あとから変更できません</li>
        </ul>

        <button className="button" type="button" onClick={() => navigate('/', { replace: true })}>
          はじめる
        </button>
      </section>
    )
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">新規登録</h1>
      <p className="auth-lead">表示名とパスワードを決めるだけ。ユーザーIDは自動で作られます</p>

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
        <button className="button" type="submit">
          登録する
        </button>
      </form>

      <p className="auth-switch">
        アカウントをお持ちの方は <Link to="/login">ログイン</Link>
      </p>
    </section>
  )
}
