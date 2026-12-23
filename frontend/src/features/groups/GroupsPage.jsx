import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { lookupUser } from '../../api/authApi.js'
import Avatar from '../../components/Avatar.jsx'
import { SkeletonList } from '../../components/Loading.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { changePermission, createGroup, fetchGroups, inviteMember, leaveGroup } from './groupsApi.js'
import './groups.css'

function MemberForm({ group, busy, run }) {
  const [codes, setCodes] = useState([''])
  const [duplicate, setDuplicate] = useState(false)
  const [sending, setSending] = useState(false)
  const [lookupError, setLookupError] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    if (new Set(codes).size !== codes.length) {
      setDuplicate(true)
      return
    }
    const name = group?.name ?? new FormData(form).get('name').trim()
    // 人違いに気づけるように、確認には名前も出す
    let people
    setLookupError('')
    setSending(true)
    try {
      const users = await Promise.all(codes.map(lookupUser))
      people = users.map((user) => `${user.displayName}（@${user.userCode}）`).join('\n')
    } catch (e) {
      setLookupError(e.message)
      return
    } finally {
      setSending(false)
    }
    if (!window.confirm(`「${name}」に${codes.length}人を追加しますか？\n${people}\n相手の承認なしですぐに参加します。`)) return
    setSending(true)
    const success = await run(
      () => group ? inviteMember(group.id, codes[0]) : createGroup(name, codes),
      `「${name}」に${codes.length}人を追加しました`,
    )
    setSending(false)
    if (success) setCodes([''])
  }

  return (
    <form className="group-form" onSubmit={submit}>
      {!group && (
        <label className="field">グループ名
          <input name="name" maxLength={20} required pattern=".*\S.*" placeholder="例：旅行メンバー" disabled={busy} />
        </label>
      )}
      {codes.map((code, index) => (
        <div className="group-invite-row" key={index}>
          <label className="field">招待する人のユーザーID{!group && `（${index + 1}人目）`}
            <input required maxLength={30} pattern="[a-z0-9_]{3,30}" autoCapitalize="none"
              autoComplete="off" placeholder="例：bob" disabled={busy} value={code}
              onChange={(event) => {
                setDuplicate(false)
                setCodes(codes.map((value, i) => i === index ? event.target.value.trim() : value))
              }} />
          </label>
          {codes.length > 1 && (
            <button type="button" className="button button-danger" disabled={busy}
              aria-label={`${index + 1}人目を削除`} onClick={() => {
                setDuplicate(false)
                setCodes(codes.filter((_, i) => i !== index))
              }}>削除</button>
          )}
        </div>
      ))}
      {lookupError && <p role="alert" className="error">{lookupError}</p>}
      {duplicate && <p role="alert" className="error">同じユーザーIDが複数入力されています。</p>}
      {!group && (
        <button type="button" className="button button-outline" disabled={busy}
          onClick={() => setCodes([...codes, ''])}>＋ もう1人招待する</button>
      )}
      <small>招待した人は承認なしですぐに参加します。</small>
      <button className={group ? 'button button-outline' : 'button'} disabled={busy}>
        {sending ? (group ? '追加中…' : '作成中…') : group ? 'メンバーを追加' : 'グループを作成'}
      </button>
    </form>
  )
}

// focused：お知らせから開いたグループ（はじめからメンバーの一覧を開いて、そこまで動かす）
function GroupCard({ group, busy, run, focused }) {
  const { id, name, members } = group
  const me = members.find((member) => member.self)
  const [leaving, setLeaving] = useState(false)
  const cardRef = useRef(null)

  useEffect(() => {
    if (focused) cardRef.current.scrollIntoView({ block: 'center' })
  }, [focused])

  async function leave() {
    const next = members.find((member) => !member.self)
    let message = `「${name}」を退会しますか？`
    if (!next) message += '\n最後の1人のため、グループも削除されます。'
    else if (me.owner) message += `\n管理者は ${next.displayName}（@${next.userCode}）さんに引き継がれます。`
    if (!window.confirm(message)) return
    setLeaving(true)
    await run(() => leaveGroup(id), `「${name}」を退会しました`)
    setLeaving(false)
  }

  return (
    <div className="group-card" ref={cardRef}>
      <p className="group-card__title">{name}（{members.length}人）</p>
      <p className="group-card__names">{members.map((member) => member.displayName).join('・')}</p>
      {/* グループでいちばん使うのは割り勘なので、開かなくても押せるところに置く */}
      <Link className="button" to={`/payment/groups/${id}/splits`}>割り勘</Link>
      <details className="group-card__settings" open={focused}>
        <summary>メンバー・招待</summary>
        <ul>
          {members.map((member) => (
            <li key={member.userCode}>
              <Avatar name={member.displayName} userCode={member.userCode} />
              <div className="group-member">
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
        <button type="button" className="group-leave" disabled={busy} onClick={leave}>
          {leaving ? '退会中…' : 'グループを退会'}
        </button>
      </details>
    </div>
  )
}

export default function GroupsPage() {
  const focusId = useLocation().state?.groupId
  const [groups, setGroups] = useState(null)
  const [creating, setCreating] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false) // 一覧を取れなかったか
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    fetchGroups()
      .then((data) => { if (!ignore) setGroups(data) })
      .catch((e) => {
        if (ignore) return
        setError(e.message)
        setLoadFailed(true)
      })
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
        setLoadFailed(false)
      } catch {
        setGroups(null)
        setLoadFailed(true)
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
      <PageHeader title="グループ" backTo="/payment" backLabel="請求先の選択に戻る" />
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button" disabled={busy} aria-expanded={creating}
        onClick={() => { setCreating(!creating); setNotice(''); setError('') }}>
        {creating ? '作成をやめる' : 'グループを作成する'}
      </button>
      {creating ? <MemberForm busy={busy} run={run} /> : groups ? (
        <>
          <h2>参加中のグループ（{groups.length}）</h2>
          {!groups.length && <p className="muted">参加しているグループはありません。</p>}
          {groups.map((group) => <GroupCard key={group.id} group={group} busy={busy} run={run}
            focused={group.id === focusId} />)}
        </>
      ) : !loadFailed && (
        <>
          <h2>参加中のグループ</h2>
          <SkeletonList />
        </>
      )}
    </section>
  )
}
