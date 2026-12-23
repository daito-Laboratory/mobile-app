import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SkeletonList } from '../../components/Loading.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchGroups } from '../groups/groupsApi.js'
import { createSplit, fetchSplits } from './splitApi.js'
import './split.css'

// グループの割り勘の一覧と、新しい割り勘の作成
export default function SplitListPage() {
  const { groupId } = useParams()
  const navigate = useNavigate()
  const [groupName, setGroupName] = useState('')
  const [splits, setSplits] = useState(null)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    fetchSplits(groupId)
      .then((data) => !ignore && setSplits(data))
      .catch((e) => !ignore && setError(e.message))
    fetchGroups()
      .then((groups) => !ignore && setGroupName(groups.find((g) => String(g.id) === groupId)?.name ?? ''))
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [groupId])

  async function handleCreate(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { id } = await createSplit(groupId, title.trim())
      navigate(`/payment/splits/${id}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <section className="page split-page">
      <PageHeader title={groupName ? `${groupName}の割り勘` : '割り勘'} backTo="/payment/groups" backLabel="グループに戻る" />

      <form className="split-card split-create" onSubmit={handleCreate}>
        <label className="field">
          割り勘の名前
          <input
            maxLength={20}
            required
            pattern=".*\S.*"
            placeholder="例：京都旅行"
            value={title}
            disabled={busy}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <button className="button" disabled={busy}>
          {busy ? '作成中…' : '割り勘を作る'}
        </button>
      </form>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!splits ? (
        !error && <SkeletonList />
      ) : splits.length === 0 ? (
        <p className="muted">まだ割り勘はありません</p>
      ) : (
        <ul className="split-list">
          {splits.map((s) => (
            <li key={s.id}>
              <Link className="split-card split-list__item" to={`/payment/splits/${s.id}`}>
                <span className="split-list__title">
                  {s.title}
                  {s.confirmed && <span className="split-badge">確定済み</span>}
                </span>
                <span className="split-list__meta">
                  {s.expenseCount}件 ・ {formatYen(s.total)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
