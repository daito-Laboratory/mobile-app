// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Skeleton } from '../../components/Loading.jsx'
import { fetchBalance, MAX_BALANCE, MAX_CHARGE_AMOUNT } from './balanceApi.js'
import { formatYen } from '../../utils/format.js'
import './balance.css'
import HelpMark from '../../components/HelpMark.jsx'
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

// 残高画面（/balance）：残高の確認と、チャージ・送金への入口
export default function BalancePage() {
  const [data, setData] = useState(null) // { balance, updatedAt }
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // 残高を取得して表示に反映する
  const load = useCallback(
    () =>
      fetchBalance()
        .then((d) => {
          setData(d)
          setError('')
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false)),
    [],
  )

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
        <div className="balance-card__head">
          <p className="balance-label">利用可能な残高</p>
          <HelpMark topic="残高">
            <p>この残高はアプリ内の仮想残高です。実際のお金は動きません。</p>
          </HelpMark>
        </div>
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
    </section>
  )
}
