import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserField from '../components/UserField.jsx'
import {
  DISPLAY_NAME_MAX,
  PASSWORD_MIN,
  USER_CODE_MAX,
  validateDisplayName,
  validatePassword,
  validatePasswordConfirm,
  validateUserCode,
} from '../utils/userValidation.js'
import './UserSettings.css'

// 新規登録画面
// ※ 今は画面遷移だけ。入力チェックが通ればホームへ進む（登録処理は未実装）
export default function SignupPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ userCode: '', displayName: '', password: '', passwordConfirm: '' })
  const [submitted, setSubmitted] = useState(false)

  const errors = {
    userCode: validateUserCode(form.userCode),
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
    navigate('/', { replace: true })
  }

  return (
    <section className="page auth-page">
      <h1 className="auth-title">新規登録</h1>
      <p className="auth-lead">ユーザーIDは送金相手を探すときに使います</p>

      <form className="user-form" onSubmit={handleSubmit} noValidate>
        <UserField
          label="ユーザーID"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={USER_CODE_MAX}
          placeholder="例：alice"
          hint={`半角英小文字・数字・_ で3〜${USER_CODE_MAX}文字。あとから変更できません`}
          value={form.userCode}
          onChange={(e) => update('userCode', e.target.value.trim())}
          error={submitted ? errors.userCode : ''}
        />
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
