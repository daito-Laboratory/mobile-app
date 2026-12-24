// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { Skeleton } from '../../components/Loading.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { formatYen } from '../../utils/format.js'
import { fetchBalance } from '../balance/balanceApi.js'
import PaymentRequestRow from '../payment/PaymentRequestRow.jsx'
import PersonPicker from './PersonPicker.jsx'
import { fetchRecipient, MAX_MEMO_LENGTH, MAX_TRANSFER_AMOUNT } from './transferApi.js'
import usePersonPicker from './usePersonPicker.js'
import './transfer.css'

// 送金画面（docs/transfer.md の「画面の流れ」）
//   1. 送金先を選ぶ：上から「検索（ユーザーIDか電話番号）」「取引した相手の一覧（枠の中でスクロール）」「請求一覧」のボタン
//   2. 検索・取引した相手で選んだときは、金額を入れてから確認画面へ
//      「請求一覧」では届いた請求の一覧を出し、選ぶと金額は請求の金額に決まり、そのまま確認画面へ
export default function TransferPage() {
  const navigate = useNavigate()
  // 確認画面から「戻って修正する」で来たときは、選んだ相手・金額・内容を復元する
  // お知らせの請求を押して来たときは、その請求の番号（paymentRequestId）が入っている
  const back = useLocation().state
  const focusId = back?.paymentRequestId

  // 届いた請求は、下部タブの件数と同じものを使う（components/Layout.jsx で取っている）
  const { items: requests, loadError: requestsError, loaded: requestsLoaded } = useOutletContext().paymentRequests

  const [recipient, setRecipient] = useState(back?.recipient ?? null) // 選んだ相手。null の間は送金先を選ぶ段階
  const [amount, setAmount] = useState(back?.amount ? String(back.amount) : '')
  const [memo, setMemo] = useState(back?.memo ?? '') // 何のお金か（任意）
  // 届いた請求の一覧を開いているか。お知らせの請求を押して来たときは、はじめから開く
  const [showRequests, setShowRequests] = useState(focusId !== undefined)
  const [balance, setBalance] = useState(null)
  const [balanceError, setBalanceError] = useState(false) // 残高を取れなかった
  const [loadError, setLoadError] = useState('')

  const picker = usePersonPicker(fetchRecipient) // 検索と、取引した相手

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => {
        setBalanceError(true)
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
    setMemo('')
  }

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
      navigate('/transfer/confirm', { state: { recipient, amount: value, memo: memo.trim() } })
    }

    return (
      <section className="page">
        <PageHeader title="金額を入力" onBack={() => setRecipient(null)} backLabel="送金先の選択に戻る" />
        <p className="muted">現在の残高：{balanceText}</p>

        <div className="person is-selected" aria-label="送金先">
          <Avatar name={recipient.displayName} userCode={recipient.userCode} />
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

          <label className="transfer-field">
            内容（任意）
            <input
              maxLength={MAX_MEMO_LENGTH}
              placeholder="例：昨日のランチ代"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </label>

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
            // 行の形は、請求の「送った請求」と同じ部品（請求した日時、割り勘ならイベント名のラベルも出す）。未払いしか出ないので状態は出さない
            requests.map((item) => (
              <PaymentRequestRow
                key={item.id}
                as="button"
                person={item}
                amount={item.amount}
                createdAt={item.createdAt}
                split={item.split}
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

      <PersonPicker picker={picker} onChoose={choosePerson} />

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
