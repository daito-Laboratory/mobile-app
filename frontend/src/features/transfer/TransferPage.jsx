// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import BackLink from '../../components/BackLink.jsx'
import { fetchBalance } from '../balance/balanceApi.js'
import ContactPicker from '../contacts/ContactPicker.jsx'
import { useContacts } from '../contacts/useContacts.js'
import { fetchRecipient, fetchRecipientSuggestions, MAX_TRANSFER_AMOUNT } from './transferApi.js'
import { formatYen } from '../../utils/format.js'
import './transfer.css'

// 送金画面（相手を選ぶかユーザーIDを入力し、金額を入力 → 確認画面へ）
export default function TransferPage() {
  const navigate = useNavigate()
  // 確認画面から「戻る」で来たときは、入力していた値を復元する
  const back = useLocation().state

  const [userCode, setUserCode] = useState(back?.recipient?.userCode ?? '')
  const [amount, setAmount] = useState(back?.amount ? String(back.amount) : '')
  const [balance, setBalance] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [suggestionsRequested, setSuggestionsRequested] = useState(false)
  const [suggestionsError, setSuggestionsError] = useState('')
  const [selectedRecipientCode, setSelectedRecipientCode] = useState(back?.recipient?.userCode ?? '')
  const suggestionsId = useId()
  const contacts = useContacts()

  useEffect(() => {
    fetchBalance()
      .then((data) => setBalance(data.balance))
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const prefix = userCode.trim()
    if (!prefix || prefix === selectedRecipientCode) return undefined

    let active = true
    const timeoutId = setTimeout(() => {
      setSuggestionsLoading(true)
      setSuggestionsRequested(true)
      fetchRecipientSuggestions(prefix)
        .then((results) => {
          if (active) setSuggestions(results)
        })
        .catch((requestError) => {
          if (active) setSuggestionsError(requestError.message)
        })
        .finally(() => {
          if (active) setSuggestionsLoading(false)
        })
    }, 200)

    return () => {
      active = false
      clearTimeout(timeoutId)
    }
  }, [userCode, selectedRecipientCode])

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
  const canSubmit = userCode.trim() !== '' && amount !== '' && !amountError && !checking

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    setChecking(true)
    setError('')
    try {
      // 相手が存在するか・自分でないかをサーバーで確認してから確認画面へ
      const recipient = await fetchRecipient(userCode)
      navigate('/transfer/confirm', { state: { recipient, amount: value } })
    } catch (err) {
      setError(err.message)
    } finally {
      setChecking(false)
    }
  }

  function handleUserCodeChange(e) {
    setUserCode(e.target.value)
    setSelectedRecipientCode('')
    setSuggestions([])
    setSuggestionsLoading(false)
    setSuggestionsRequested(false)
    setSuggestionsError('')
  }

  function selectSuggestion(suggestion) {
    setUserCode(suggestion.userCode)
    setSelectedRecipientCode(suggestion.userCode)
    setSuggestions([])
    setSuggestionsLoading(false)
    setSuggestionsRequested(false)
    setSuggestionsError('')
  }

  // 一覧から相手を選ぶ（選んでいる人をもう一度押すと解除）
  function selectContact(contact) {
    selectSuggestion(contact.userCode === userCode ? { userCode: '' } : contact)
  }

  return (
    <section className="page">
      <BackLink />
      <h1>送金</h1>
      <p className="muted">現在の残高：{balance === null ? '…' : formatYen(balance)}</p>

      <form className="transfer-form" onSubmit={handleSubmit}>
        <ContactPicker label="送金する相手を選ぶ" contacts={contacts}
          selectedCodes={[userCode]} onSelect={selectContact} />

        <div className="transfer-field recipient-field">
          <label htmlFor={`${suggestionsId}-input`}>送金先のユーザーID</label>
          <input
            id={`${suggestionsId}-input`}
            type="text"
            autoCapitalize="none"
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestions.length > 0}
            aria-controls={suggestions.length > 0 ? suggestionsId : undefined}
            placeholder="例：bob"
            value={userCode}
            onChange={handleUserCodeChange}
          />
          {suggestionsLoading && (
            <p className="recipient-suggestion-status" role="status">候補を検索中…</p>
          )}
          {suggestionsError && <p className="error">{suggestionsError}</p>}
          {suggestionsRequested && !suggestionsLoading && !suggestionsError
            && suggestions.length === 0 && (
              <p className="recipient-suggestion-status">該当する候補はありません</p>
            )}
          {suggestions.length > 0 && (
            <ul className="recipient-suggestions" id={suggestionsId} role="listbox">
              {suggestions.map((suggestion) => (
                <li key={suggestion.userCode}>
                  <button
                    className="recipient-suggestion"
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={() => selectSuggestion(suggestion)}
                  >
                    <span className="recipient-suggestion-code">{suggestion.userCode}</span>
                    <span className="recipient-suggestion-name">{suggestion.displayName}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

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
          />
        </label>
        {amountError && <p className="error">{amountError}</p>}
        {error && <p className="error">{error}</p>}

        <button className="button" type="submit" disabled={!canSubmit}>
          {checking ? '確認中…' : '確認へ'}
        </button>
      </form>
    </section>
  )
}
