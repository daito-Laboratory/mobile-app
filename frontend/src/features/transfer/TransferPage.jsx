// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { Skeleton, SkeletonList } from '../../components/Loading.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchBalance } from '../balance/balanceApi.js'
import { isPhoneNumber } from '../../utils/userValidation.js'
import { fetchPartners, fetchRecipient, fetchRecipientSuggestions, MAX_TRANSFER_AMOUNT } from './transferApi.js'
import './transfer.css'

// 入力してから検索するまで待つ時間（ミリ秒）。1文字ごとに問い合わせないようにする
const SEARCH_DELAY = 250

// 相手1人分の行（頭文字のアイコン・表示名、右に金額）。showCode なら名前の下にユーザーIDも出す（検索の結果）
function PersonButton({ person, amount, showCode, focused, buttonRef, onClick }) {
  return (
    <button
      type="button"
      ref={buttonRef}
      className={'person' + (focused ? ' is-focused' : '')}
      onClick={onClick}
    >
      <span className="person__avatar" aria-hidden="true">
        {person.displayName.charAt(0)}
      </span>
      <span className="person__name">
        {person.displayName}
        {showCode && <span className="person__code">@{person.userCode}</span>}
      </span>
      {amount !== undefined && <span className="person__amount">{formatYen(amount)}</span>}
    </button>
  )
}

// 送金画面（docs/transfer.md の「画面の流れ」）
//   1. 送金先を選ぶ：上から「検索（ユーザーIDか電話番号）」「取引した相手の一覧（枠の中でスクロール）」「請求一覧」のボタン
//   2. 検索・取引した相手で選んだときは、金額を入れてから確認画面へ
//      「請求一覧」では届いた請求の一覧を出し、選ぶと金額は請求の金額に決まり、そのまま確認画面へ
export default function TransferPage() {
  const navigate = useNavigate()
  // 確認画面から「戻って修正する」で来たときは、選んだ相手と金額を復元する
  // お知らせの請求を押して来たときは、その請求の番号（paymentRequestId）が入っている
  const back = useLocation().state
  const focusId = back?.paymentRequestId

  // 届いた請求は、下部タブの件数と同じものを使う（components/Layout.jsx で取っている）
  const { items: requests, loadError: requestsError, loaded: requestsLoaded } = useOutletContext().paymentRequests

  const [recipient, setRecipient] = useState(back?.recipient ?? null) // 選んだ相手。null の間は送金先を選ぶ段階
  const [amount, setAmount] = useState(back?.amount ? String(back.amount) : '')
  // 届いた請求の一覧を開いているか。お知らせの請求を押して来たときは、はじめから開く
  const [showRequests, setShowRequests] = useState(focusId !== undefined)
  const [balance, setBalance] = useState(null)
  const [partners, setPartners] = useState(null) // 取引したことがある相手。null は読み込み中
  const [balanceError, setBalanceError] = useState(false) // 残高を取れなかった
  const [loadError, setLoadError] = useState('')

  const [query, setQuery] = useState('')
  // 検索の結果。query は結果がどの入力に対するものか（入力が変わったら古い結果は出さない）
  const [search, setSearch] = useState({ query: '', results: [], error: '' })

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => {
        setBalanceError(true)
        setLoadError(e.message)
      })
    fetchPartners()
      .then(setPartners)
      .catch((e) => {
        setPartners([])
        setLoadError(e.message)
      })
  }, [])

  // お知らせから来たときは、その請求まで動かして目立たせる
  const focusRef = useRef(null)
  const focusLoaded = requests.some((item) => item.id === focusId)
  useEffect(() => {
    if (focusLoaded) focusRef.current?.scrollIntoView({ block: 'center' })
  }, [focusLoaded])

  // 請求一覧：金額は請求の金額に決まっているので、そのまま確認画面へ
  function chooseRequest(item) {
    navigate('/transfer/confirm', {
      state: {
        recipient: { userCode: item.userCode, displayName: item.displayName },
        amount: item.amount,
        paymentRequestId: item.id,
      },
    })
  }

  // 検索・取引した相手：相手を選んだら、金額を入れる段階へ
  function choosePerson(person) {
    setRecipient(person)
    setAmount('')
  }

  // 入力したら、少し待ってから相手を探す（検索ボタンはない）
  //   ユーザーID：入力した文字で始まる人（最大10人。自分は出ない）
  //   電話番号：10〜11桁そろったときだけ、その番号の人（途中の数字では探さない。他人の番号を探れないようにする）
  const trimmed = query.trim()
  useEffect(() => {
    if (trimmed === '') return undefined
    let active = true
    const timer = setTimeout(async () => {
      let next = { query: trimmed, results: [], error: '' }
      try {
        if (isPhoneNumber(trimmed)) {
          next.results = [await fetchRecipient(trimmed)]
        } else {
          next.results = await fetchRecipientSuggestions(trimmed)
        }
      } catch (err) {
        // いない番号は「見つからない」と同じ表示にする。自分の番号などはそのメッセージを出す
        if (err.status !== 404) next.error = err.message
      }
      if (active) setSearch(next)
    }, SEARCH_DELAY)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [trimmed])
  const searched = trimmed !== '' && search.query === trimmed // 今の入力の結果が出ている

  // 残高：読み込み中はグレーの枠、取れなかったら「—」（docs/design.md の「読み込み中の表示」）
  const balanceText = balance !== null ? formatYen(balance) : balanceError ? '—' : <Skeleton width="5em" />

  // ---- 2. 金額を入れる（検索・取引した相手で選んだあと） ----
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
    const canSubmit = amount !== '' && !amountError && (balance !== null || balanceError)

    function handleSubmit(e) {
      e.preventDefault()
      if (!canSubmit) return
      navigate('/transfer/confirm', { state: { recipient, amount: value } })
    }

    return (
      <section className="page">
        <PageHeader title="金額を入力" onBack={() => setRecipient(null)} backLabel="送金先の選択に戻る" />
        <p className="muted">現在の残高：{balanceText}</p>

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

  // ---- 1b. 請求一覧（届いた請求の一覧） ----
  if (showRequests) {
    return (
      <section className="page">
        <PageHeader title="請求一覧" onBack={() => setShowRequests(false)} backLabel="送金先の選択に戻る" />
        {requestsError && <p className="error">請求を取得できません。{requestsError}</p>}
        <div className="person-list">
          {!requestsLoaded ? null : requests.length === 0 ? (
            <p className="muted">届いている請求はありません</p>
          ) : (
            requests.map((item) => (
              <PersonButton
                key={item.id}
                person={item}
                amount={item.amount}
                focused={item.id === focusId}
                buttonRef={item.id === focusId ? focusRef : undefined}
                onClick={() => chooseRequest(item)}
              />
            ))
          )}
        </div>
      </section>
    )
  }

  // ---- 1. 送金先を選ぶ（上：検索、真ん中：取引した相手、下：請求一覧） ----
  return (
    <section className="page transfer-select">
      <h1>送金</h1>
      <p className="muted">現在の残高：{balanceText}</p>
      {loadError && <p className="error">{loadError}</p>}

      <div className="transfer-select__search">
        <label className="transfer-field">
          ユーザーIDまたは電話番号で探す
          <input
            type="search"
            autoCapitalize="none"
            autoComplete="off"
            placeholder="例：bob / 09012345678"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {trimmed !== '' && (
          <div className="person-list search-results" role="region" aria-label="検索の結果" aria-live="polite">
            {!searched ? (
              <p className="muted">検索中…</p>
            ) : search.error ? (
              <p className="error">{search.error}</p>
            ) : search.results.length === 0 ? (
              <p className="muted">見つかりません</p>
            ) : (
              search.results.map((person) => (
                <PersonButton key={person.userCode} person={person} showCode onClick={() => choosePerson(person)} />
              ))
            )}
          </div>
        )}
      </div>

      <section className="transfer-select__partners" aria-labelledby="partners-heading">
        <h2 id="partners-heading" className="transfer-select__heading">取引した相手</h2>
        <div className="person-list partner-box">
          {partners === null ? (
            <SkeletonList />
          ) : partners.length === 0 ? (
            <p className="muted">まだ取引した相手がいません</p>
          ) : (
            partners.map((person) => (
              <PersonButton key={person.userCode} person={person} onClick={() => choosePerson(person)} />
            ))
          )}
        </div>
      </section>

      <button
        type="button"
        className="button button-outline transfer-select__requests"
        aria-label={requests.length > 0 ? `請求一覧（${requests.length} 件）` : undefined}
        onClick={() => setShowRequests(true)}
      >
        請求一覧
        {requests.length > 0 && <span className="transfer-tab__count">{requests.length}</span>}
      </button>
    </section>
  )
}
