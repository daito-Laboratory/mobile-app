// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Skeleton, SkeletonList } from '../../components/Loading.jsx'
import { fetchBalance, fetchCharges, MAX_BALANCE, MAX_CHARGE_AMOUNT } from './balanceApi.js'
import { formatYen } from '../../utils/format.js'
import './balance.css'
import PageHeader from '../../components/PageHeader.jsx'

// 日時を「2026/12/21 15:00」の形にする
function formatDateTime(iso) {
  return new Date(iso).toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 残高画面（/balance）：残高の確認と、チャージ・送金への入口、チャージ履歴
export default function BalancePage() {
  const [data, setData] = useState(null) // { balance, updatedAt }
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [charges, setCharges] = useState(null) // チャージ履歴（null は読み込み中）
  const [chargesError, setChargesError] = useState('')

  // 残高とチャージ履歴を取得して表示に反映する。片方が失敗しても、もう片方は出す
  const load = useCallback(() => {
    const balance = fetchBalance()
      .then((d) => {
        setData(d)
        setError('')
      })
      .catch((e) => setError(e.message))
    const history = fetchCharges()
      .then((list) => {
        setCharges(list)
        setChargesError('')
      })
      .catch((e) => setChargesError(e.message))
    return Promise.all([balance, history]).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  function handleRefresh() {
    setLoading(true)
    load()
  }

  const chargeable = data ? Math.max(0, MAX_BALANCE - data.balance) : null

  return (
    <section className="page">
      <PageHeader title="残高" />

      <div className="balance-card">
        <p className="balance-label">残高</p>
        {error ? (
          <p className="error">{error}</p>
        ) : (
          <p className="balance-amount">{data ? formatYen(data.balance) : <Skeleton width="5em" />}</p>
        )}
        <div className="balance-meta">
          <span>{data ? `最終更新 ${formatDateTime(data.updatedAt)}` : ''}</span>
          <button type="button" className="link-button" onClick={handleRefresh} disabled={loading}>
            {loading ? '更新中…' : '更新'}
          </button>
        </div>
      </div>

      <div className="balance-actions">
        <Link className="button" to="/charge">
          チャージする
        </Link>
        <Link className="button button-outline" to="/transfer">
          送金する
        </Link>
      </div>

      <dl className="balance-info">
        <div>
          <dt>あとチャージできる金額</dt>
          <dd>{chargeable === null ? (error ? '—' : <Skeleton width="5em" />) : formatYen(chargeable)}</dd>
        </div>
        <div>
          <dt>1回のチャージ上限</dt>
          <dd>{formatYen(MAX_CHARGE_AMOUNT)}</dd>
        </div>
        <div>
          <dt>残高の上限</dt>
          <dd>{formatYen(MAX_BALANCE)}</dd>
        </div>
      </dl>

      <h2 className="charge-history-title">チャージ履歴</h2>
      {chargesError ? (
        <p className="error">{chargesError}</p>
      ) : charges === null ? (
        <SkeletonList />
      ) : charges.length === 0 ? (
        <p className="muted">チャージ履歴はありません</p>
      ) : (
        <ul className="charge-history">
          {charges.map((charge) => (
            <li key={charge.id}>
              <time dateTime={charge.createdAt}>{formatDateTime(charge.createdAt)}</time>
              <span className="charge-history__result">
                <span className="charge-history__amount">+{formatYen(charge.amount)}</span>
                <span className="charge-history__after">チャージ後の残高 {formatYen(charge.balanceAfter)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
