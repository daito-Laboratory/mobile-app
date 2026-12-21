import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UserField from '../components/UserField.jsx'
import { DISPLAY_NAME_MAX, validateDisplayName } from '../utils/userValidation.js'
import './UserSettings.css'

// ログイン中のユーザー（仮）。ログイン機能ができたら API から取得する
// db/init/02_seed.sql のデモユーザーと同じ
const DUMMY_USER = { userCode: 'alice', displayName: 'Alice' }

// 設定画面（プロフィール確認・編集、ログアウト）
// ※ 今は画面だけ。保存しても画面上の表示が変わるだけで、DB には保存されない
export default function SettingsPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState(DUMMY_USER)
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [notice, setNotice] = useState('')

  const nameError = validateDisplayName(draftName)

  function startEdit() {
    setDraftName(user.displayName)
    setSubmitted(false)
    setNotice('')
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
  }

  function handleSave(e) {
    e.preventDefault()
    setSubmitted(true)
    if (nameError) return
    setUser((prev) => ({ ...prev, displayName: draftName.trim() }))
    setEditing(false)
    setNotice('表示名を変更しました')
  }

  function handleLogout() {
    if (!window.confirm('ログアウトしますか？')) return
    navigate('/login', { replace: true })
  }

  return (
    <section className="page">
      <h1>設定</h1>

      <div className="profile-card">
        <div className="profile-avatar" aria-hidden="true">
          {user.displayName.charAt(0)}
        </div>
        <div>
          <p className="profile-name">{user.displayName}</p>
          <p className="profile-code">@{user.userCode}</p>
        </div>
      </div>

      {notice && (
        <p className="user-notice" role="status">
          {notice}
        </p>
      )}

      <h2 className="section-title">プロフィール</h2>
      {editing ? (
        <form className="user-form" onSubmit={handleSave} noValidate>
          <UserField
            label="表示名"
            type="text"
            autoComplete="nickname"
            maxLength={DISPLAY_NAME_MAX}
            hint="送金相手に表示される名前です"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            error={submitted ? nameError : ''}
            autoFocus
          />
          <div className="button-row">
            <button className="button button-outline" type="button" onClick={cancelEdit}>
              キャンセル
            </button>
            <button className="button" type="submit">
              保存する
            </button>
          </div>
        </form>
      ) : (
        <>
          <dl className="profile-list">
            <div className="profile-row">
              <dt>ユーザーID</dt>
              <dd>{user.userCode}</dd>
            </div>
            <div className="profile-row">
              <dt>表示名</dt>
              <dd>{user.displayName}</dd>
            </div>
          </dl>
          <button className="button button-outline" type="button" onClick={startEdit}>
            表示名を編集する
          </button>
        </>
      )}

      <h2 className="section-title">アカウント</h2>
      <button className="button button-danger" type="button" onClick={handleLogout}>
        ログアウト
      </button>
    </section>
  )
}
