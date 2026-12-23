import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchMe, logout, updateDisplayName } from '../api/authApi.js'
import Avatar from '../components/Avatar.jsx'
import { Skeleton, SkeletonAvatar } from '../components/Loading.jsx'
import UserField from '../components/UserField.jsx'
import { DISPLAY_NAME_MAX, validateDisplayName } from '../utils/userValidation.js'
import './UserSettings.css'
import PageHeader from '../components/PageHeader.jsx'

// 設定画面（プロフィール確認・編集、ログアウト）
export default function SettingsPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null) // { userCode, displayName }。null は読み込み中
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false) // 二重送信防止
  const [saveError, setSaveError] = useState('')
  const [notice, setNotice] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    fetchMe()
      .then(setUser)
      .catch((e) => setLoadError(e.message))
  }, [])

  const nameError = validateDisplayName(draftName)

  function startEdit() {
    setDraftName(user.displayName)
    setSubmitted(false)
    setSaveError('')
    setNotice('')
    setEditing(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSubmitted(true)
    if (nameError || saving) return
    setSaving(true)
    setSaveError('')
    try {
      setUser(await updateDisplayName(draftName.trim()))
      setEditing(false)
      setNotice('表示名を変更しました')
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    if (!window.confirm('ログアウトしますか？')) return
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  // 名前とIDの場所に、届くまで出すもの（取れなかったときは「—」）
  const pending = loadError ? '—' : <Skeleton width="6em" />

  return (
    <section className="page">
      <PageHeader title="設定" />
      {loadError && (
        <p className="user-error" role="alert">
          {loadError}
        </p>
      )}

      <div className="profile-card">
        {user ? <Avatar name={user.displayName} large /> : !loadError && <SkeletonAvatar large />}
        <div>
          <p className="profile-name">{user ? user.displayName : pending}</p>
          <p className="profile-code">{user ? `@${user.userCode}` : pending}</p>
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
          {saveError && (
            <p className="user-error" role="alert">
              {saveError}
            </p>
          )}
          <div className="button-row">
            <button className="button button-outline" type="button" onClick={() => setEditing(false)}>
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
              <dd>{user ? user.userCode : pending}</dd>
            </div>
            <div className="profile-row">
              <dt>表示名</dt>
              <dd>{user ? user.displayName : pending}</dd>
            </div>
          </dl>
          <button className="button button-outline" type="button" onClick={startEdit} disabled={!user}>
            表示名を編集する
          </button>
        </>
      )}

      <h2 className="section-title">アカウント</h2>
      <button className="button button-danger" type="button" onClick={handleLogout} disabled={loggingOut}>
        {loggingOut ? 'ログアウト中…' : 'ログアウト'}
      </button>
    </section>
  )
}
