// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useId, useState } from 'react'
import { fetchRecipientSuggestions } from './transferApi.js'
import './transfer.css'

// 相手のユーザーIDか電話番号の入力欄。入力した文字で始まるIDの候補を出し、押すと入る（IDでの請求で使う。送金画面の検索は TransferPage の中で、入力したら探す形）。電話番号の候補は出さない
export default function RecipientField({ label, value, onChange }) {
  const [suggestions, setSuggestions] = useState([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [suggestionsRequested, setSuggestionsRequested] = useState(false)
  const [suggestionsError, setSuggestionsError] = useState('')
  const [selectedCode, setSelectedCode] = useState('')
  const suggestionsId = useId()

  useEffect(() => {
    const prefix = value.trim()
    if (!prefix || prefix === selectedCode) return undefined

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
  }, [value, selectedCode])

  function handleChange(e) {
    onChange(e.target.value)
    setSelectedCode('')
    setSuggestions([])
    setSuggestionsLoading(false)
    setSuggestionsRequested(false)
    setSuggestionsError('')
  }

  function selectSuggestion(suggestion) {
    onChange(suggestion.userCode)
    setSelectedCode(suggestion.userCode)
    setSuggestions([])
    setSuggestionsRequested(false)
    setSuggestionsError('')
  }

  return (
    <div className="transfer-field recipient-field">
      <label htmlFor={`${suggestionsId}-input`}>{label}</label>
      <input
        id={`${suggestionsId}-input`}
        type="text"
        autoCapitalize="none"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggestions.length > 0}
        aria-controls={suggestions.length > 0 ? suggestionsId : undefined}
        placeholder="例：bob / 09012345678"
        value={value}
        onChange={handleChange}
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
  )
}
