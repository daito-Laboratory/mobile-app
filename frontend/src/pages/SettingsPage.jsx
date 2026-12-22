import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { changeDisplayName, fetchMe } from '../api/userApi.js'
import UserField from '../components/UserField.jsx'
import { DISPLAY_NAME_MAX, validateDisplayName } from '../utils/userValidation.js'
import './UserSettings.css'

// 設定画面（プロフィール確認・編集、ログアウト）
// プロフィールの取得と表示名の保存は API（docs/user.md）。ログアウトはまだ画面の移動だけ
export default function SettingsPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let ignore = false
    fetchMe()
      .then((data) => {
        if (!ignore) setUser(data)
      })
      .catch((e) => {
        if (!ignore) setLoadError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [])

  const nameError = validateDisplayName(draftName)

  function startEdit() {
    setDraftName(user.displayName)
    setSubmitted(false)
    setNotice('')
    setSaveError('')
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || saving) return
    setSaving(true)
    setSaveError('')
    try {
      setUser(await changeDisplayName(draftName.trim()))
      setEditing(false)
      setNotice('表示名を変更しました')
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleLogout() {
    if (!window.confirm('ログアウトしますか？')) return
    navigate('/login', { replace: true })
  }

  if (loadError) {
    return (
      <section className="page">
        <h1>設定</h1>
        <p className="user-error" role="alert">
          {loadError}
        </p>
      </section>
    )
  }
  if (!user) {
    return (
      <section className="page">
        <h1>設定</h1>
        <p>読み込み中…</p>
      </section>
    )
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
            error={submitted ? nameError || saveError : ''}
            autoFocus
          />
          <div className="button-row">
            <button className="button button-outline" type="button" onClick={cancelEdit}>
              キャンセル
            </button>
            <button className="button" type="submit" disabled={saving}>
              {saving ? '保存中…' : '保存する'}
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
