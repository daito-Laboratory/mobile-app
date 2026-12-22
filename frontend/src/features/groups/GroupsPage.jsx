import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { changePermission, createGroup, fetchGroups, inviteMember, leaveGroup } from './groupsApi.js'
import './groups.css'

function MemberForm({ group, busy, run }) {
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const code = data.get('code').trim()
    const name = group?.name ?? data.get('name').trim()
    if (!window.confirm(`「${name}」に @${code} さんを追加しますか？\n相手の承認なしですぐに参加します。`)) return
    const success = await run(
      () => group ? inviteMember(group.id, code) : createGroup(name, code),
      `「${name}」に @${code} さんを追加しました`,
    )
    if (success) form.reset()
  }

  return (
    <form className="group-form" onSubmit={submit}>
      {!group && (
        <label className="field">グループ名
          <input name="name" maxLength={20} required pattern=".*\S.*" placeholder="例：旅行メンバー" disabled={busy} />
        </label>
      )}
      <label className="field">招待する人のユーザーID
        <input name="code" required maxLength={30} pattern="[a-z0-9_]{3,30}" autoCapitalize="none"
          autoComplete="off" placeholder="例：bob" disabled={busy} />
      </label>
      <small>招待した人は承認なしですぐに参加します。</small>
      <button className="button" disabled={busy}>{group ? 'メンバーを追加' : 'グループを作成'}</button>
    </form>
  )
}

function GroupCard({ group, busy, run }) {
  const { id, name, members } = group
  const me = members.find((member) => member.self)

  function leave() {
    const next = members.find((member) => !member.self)
    let message = `「${name}」を退会しますか？`
    if (!next) message += '\n最後の1人のため、グループも削除されます。'
    else if (me.owner) message += `\n管理者は ${next.displayName}（@${next.userCode}）さんに引き継がれます。`
    if (window.confirm(message)) run(() => leaveGroup(id), `「${name}」を退会しました`)
  }

  return (
    <details className="group-card">
      <summary>{name}（{members.length}人）</summary>
      <ul>
        {members.map((member) => (
          <li key={member.userCode}>
            <div>
              <strong>{member.displayName}{member.self && '（自分）'}</strong>
              <small>@{member.userCode}</small>
            </div>
            {member.owner ? <span>管理者</span> : me.owner ? (
              <label>
                <input type="checkbox" checked={member.canInvite} disabled={busy}
                  aria-label={`@${member.userCode} の招待権限`}
                  onChange={(event) => {
                    const enabled = event.target.checked
                    run(() => changePermission(id, member.userCode, enabled),
                      `@${member.userCode} さんの招待権限を${enabled ? '付与' : '解除'}しました`)
                  }} />
                招待を許可
              </label>
            ) : member.canInvite && <span>招待可</span>}
          </li>
        ))}
      </ul>
      {me.canInvite && <MemberForm group={group} busy={busy} run={run} />}
      <button className="button button-danger" disabled={busy} onClick={leave}>グループを退会</button>
    </details>
  )
}

export default function GroupsPage() {
  const [groups, setGroups] = useState(null)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    fetchGroups()
      .then((data) => { if (!ignore) setGroups(data) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  async function run(action, message) {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await action()
      setNotice(message)
      setCreating(false)
      try {
        setGroups(await fetchGroups())
      } catch {
        setGroups(null)
        setError('変更は完了しました。一覧を再読み込みしてください。')
      }
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page groups-page">
      <Link to="/">‹ ホームに戻る</Link>
      <h1>グループ</h1>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!groups ? !error && <p>読み込み中…</p> : (
        <>
          <button className="button" disabled={busy} aria-expanded={creating}
            onClick={() => { setCreating(!creating); setNotice(''); setError('') }}>
            {creating ? '作成をやめる' : 'グループを作成する'}
          </button>
          {creating ? <MemberForm busy={busy} run={run} /> : (
            <>
              <h2>参加中のグループ（{groups.length}）</h2>
              {!groups.length && <p className="muted">参加しているグループはありません。</p>}
              {groups.map((group) => <GroupCard key={group.id} group={group} busy={busy} run={run} />)}
            </>
          )}
        </>
      )}
    </section>
  )
}
