// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchBalance } from '../balance/balanceApi.js'
import { fetchPending } from '../payment/paymentApi.js'
import { fetchPartners, fetchRecipient, MAX_TRANSFER_AMOUNT } from './transferApi.js'
import './transfer.css'

// 送金先の選び方（docs/transfer.md の「画面の流れ」）
const TABS = [
  { key: 'requests', label: '請求が来てる人' },
  { key: 'friends', label: '友達' },
  { key: 'search', label: '検索' },
]

// 相手1人分の行（頭文字のアイコン・表示名、右に金額）
function PersonButton({ person, amount, onClick }) {
  return (
    <button type="button" className="person" onClick={onClick}>
      <span className="person__avatar" aria-hidden="true">
        {person.displayName.charAt(0)}
      </span>
      <span className="person__name">{person.displayName}</span>
      {amount !== undefined && <span className="person__amount">{formatYen(amount)}</span>}
    </button>
  )
}

// 送金画面
//   1. 送金先を選ぶ：「請求が来てる人」「友達（取引したことがある相手）」「検索（ユーザーIDか電話番号）」の3つから
//   2. 請求が来てる人を選ぶと、金額は請求の金額に決まり、そのまま確認画面へ
//      友達・検索で選んだときは、金額を入れてから確認画面へ
export default function TransferPage() {
  const navigate = useNavigate()
  // 確認画面から「戻って修正する」で来たときは、選んだ相手と金額を復元する
  const back = useLocation().state

  const [recipient, setRecipient] = useState(back?.recipient ?? null) // 選んだ相手。null の間は送金先を選ぶ段階
  const [amount, setAmount] = useState(back?.amount ? String(back.amount) : '')
  const [tab, setTab] = useState(null) // 選んでいる分け方。null の間は、請求があれば「請求が来てる人」、なければ「友達」
  const [balance, setBalance] = useState(null)
  const [requests, setRequests] = useState(null) // 届いた請求。null は読み込み中
  const [friends, setFriends] = useState(null) // 取引したことがある相手。null は読み込み中
  const [loadError, setLoadError] = useState('')

  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [found, setFound] = useState(null)

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => setLoadError(e.message))
    fetchPending()
      .then(setRequests)
      .catch((e) => {
        setRequests([])
        setLoadError(e.message)
      })
    fetchPartners()
      .then(setFriends)
      .catch((e) => {
        setFriends([])
        setLoadError(e.message)
      })
  }, [])

  const activeTab = tab ?? (requests === null ? null : requests.length > 0 ? 'requests' : 'friends')

  // 請求が来てる人：金額は請求の金額に決まっているので、そのまま確認画面へ
  function chooseRequest(item) {
    navigate('/transfer/confirm', {
      state: {
        recipient: { userCode: item.userCode, displayName: item.displayName },
        amount: item.amount,
        paymentRequestId: item.id,
      },
    })
  }

  // 友達・検索：相手を選んだら、金額を入れる段階へ
  function choosePerson(person) {
    setRecipient(person)
    setAmount('')
  }

  async function handleSearch(e) {
    e.preventDefault()
    if (query.trim() === '' || searching) return
    setSearching(true)
    setSearchError('')
    setFound(null)
    try {
      // 相手がいるか・自分でないかをサーバーで確かめる（電話番号は返ってこない）
      setFound(await fetchRecipient(query))
    } catch (err) {
      setSearchError(err.message)
    } finally {
      setSearching(false)
    }
  }

  // ---- 2. 金額を入れる（友達・検索で相手を選んだあと） ----
  if (recipient) {
    const value = Number(amount)
    const amountError =
      amount === ''
        ? ''
        : !Number.isInteger(value) || value < 1
          ? '1円以上の整数で入力してください'
          : value > MAX_TRANSFER_AMOUNT
            ? `1回の送金は${formatYen(MAX_TRANSFER_AMOUNT)}までです`
            : balance !== null && value > balance
              ? '残高が不足しています'
              : ''
    const canSubmit = amount !== '' && !amountError

    function handleSubmit(e) {
      e.preventDefault()
      if (!canSubmit) return
      navigate('/transfer/confirm', { state: { recipient, amount: value } })
    }

    return (
      <section className="page">
        <PageHeader title="金額を入力" onBack={() => setRecipient(null)} backLabel="送金先の選択に戻る" />
        <p className="muted">現在の残高：{balance === null ? '…' : formatYen(balance)}</p>

        <div className="person is-selected" aria-label="送金先">
          <span className="person__avatar" aria-hidden="true">
            {recipient.displayName.charAt(0)}
          </span>
          <span className="person__name">{recipient.displayName}</span>
        </div>

        <form className="transfer-form" onSubmit={handleSubmit}>
          <label className="transfer-field">
            金額（円）
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max={MAX_TRANSFER_AMOUNT}
              placeholder="例：1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
            />
          </label>
          {amountError && <p className="error">{amountError}</p>}

          <button className="button" type="submit" disabled={!canSubmit}>
            確認へ
          </button>
        </form>
      </section>
    )
  }

  // ---- 1. 送金先を選ぶ ----
  return (
    <section className="page">
      <h1>送金</h1>
      <p className="muted">現在の残高：{balance === null ? '…' : formatYen(balance)}</p>
      {loadError && <p className="error">{loadError}</p>}

      <div className="transfer-tabs" role="tablist" aria-label="送金先の選び方">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={'transfer-tab' + (activeTab === t.key ? ' is-active' : '')}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.key === 'requests' && requests?.length > 0 && <span className="transfer-tab__count">{requests.length}</span>}
          </button>
        ))}
      </div>

      {activeTab === null && <p className="muted">読み込み中…</p>}

      {activeTab === 'requests' && (
        <div className="person-list" role="tabpanel" aria-label="請求が来てる人">
          {requests.length === 0 ? (
            <p className="muted">届いている請求はありません</p>
          ) : (
            requests.map((item) => (
              <PersonButton key={item.id} person={item} amount={item.amount} onClick={() => chooseRequest(item)} />
            ))
          )}
        </div>
      )}

      {activeTab === 'friends' && (
        <div className="person-list" role="tabpanel" aria-label="友達">
          {friends === null ? (
            <p className="muted">読み込み中…</p>
          ) : friends.length === 0 ? (
            <p className="muted">まだ取引した相手がいません</p>
          ) : (
            friends.map((person) => (
              <PersonButton key={person.userCode} person={person} onClick={() => choosePerson(person)} />
            ))
          )}
        </div>
      )}

      {activeTab === 'search' && (
        <div className="person-list" role="tabpanel" aria-label="検索">
          <form className="transfer-search" onSubmit={handleSearch}>
            <label className="transfer-field">
              ユーザーIDまたは電話番号
              <input
                type="text"
                autoCapitalize="none"
                autoComplete="off"
                placeholder="例：bob / 09012345678"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setFound(null)
                  setSearchError('')
                }}
              />
            </label>
            <button className="button" type="submit" disabled={query.trim() === '' || searching}>
              {searching ? '検索中…' : '検索'}
            </button>
          </form>
          {searchError && <p className="error">{searchError}</p>}
          {found && <PersonButton person={found} onClick={() => choosePerson(found)} />}
        </div>
      )}
    </section>
  )
}
