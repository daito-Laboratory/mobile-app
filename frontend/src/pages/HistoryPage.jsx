import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchHistory } from '../api/historyApi.js'
import { SkeletonList } from '../components/Loading.jsx'
import { fetchMyRequests } from '../features/split/splitApi.js'
import GroupRequestItem from './history/GroupRequestItem.jsx'
import TransactionItem from './history/TransactionItem.jsx'

// 一覧を読み込んで出す。読み込み中・エラー・0件の見せ方をそろえる
function HistoryList({ fetchItems, emptyText, renderItem }) {
  const [items, setItems] = useState(null) // null は読み込み中
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchItems()
      .then((data) => active && setItems(data))
      .catch((requestError) => active && setError(requestError.message))
    return () => {
      active = false
    }
  }, [fetchItems])

  if (error) return <p className="history-message history-error" role="alert">{error}</p>
  if (items === null) return <SkeletonList />
  if (items.length === 0) return <p className="history-message">{emptyText}</p>
  return <ul className="transaction-list">{items.map(renderItem)}</ul>
}

const VIEWS = [
  { view: 'transfers', label: '取引' },
  { view: 'groups', label: 'グループの請求' },
]

// 履歴画面。「取引」（送った・受け取った送金）と「グループの請求」（割り勘から届いた・送った請求。未払いも出す）を切り替える
// どちらを見ているかは URL（?view=groups）に持つので、割り勘を開いてブラウザで戻っても、同じほうが出る
export default function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'groups' ? 'groups' : 'transfers'

  return (
    <section className="page">
      <h1>履歴</h1>
      <div className="history-switch" role="group" aria-label="表示する履歴">
        {VIEWS.map((item) => (
          <button
            key={item.view}
            type="button"
            aria-pressed={view === item.view}
            onClick={() => setParams(item.view === 'groups' ? { view: 'groups' } : {}, { replace: true })}
          >
            {item.label}
          </button>
        ))}
      </div>
      {view === 'groups' ? (
        <HistoryList
          key="groups"
          fetchItems={fetchMyRequests}
          emptyText="グループの請求はありません"
          renderItem={(request) => <GroupRequestItem key={request.id} request={request} />}
        />
      ) : (
        <HistoryList
          key="transfers"
          fetchItems={fetchHistory}
          emptyText="取引履歴はありません"
          renderItem={(transaction) => <TransactionItem key={transaction.id} transaction={transaction} />}
        />
      )}
    </section>
  )
}
