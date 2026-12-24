import { useEffect, useState } from 'react'
import { isPhoneNumber } from '../../utils/userValidation.js'
import { fetchRecipient, fetchRecipientSuggestions } from './transferApi.js'

// 送金・請求・グループ招待で共通。IDは前方一致、電話番号は全桁がそろった場合だけ完全一致で探す。
export default function useRecipientSearch(query, findByPhone = fetchRecipient) {
  const trimmed = query.trim()
  const [search, setSearch] = useState(null)

  useEffect(() => {
    if (!trimmed) return
    let active = true
    const timer = setTimeout(async () => {
      const next = { query: trimmed, results: [], error: '' }
      try {
        next.results = isPhoneNumber(trimmed)
          ? [await findByPhone(trimmed)]
          : await fetchRecipientSuggestions(trimmed)
      } catch (err) {
        if (err.status !== 404) next.error = err.message
        next.status = err.status
      }
      if (active) setSearch(next)
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [trimmed, findByPhone])

  // 入力が変わったら、前の候補は表示しない。
  return search?.query === trimmed ? search : null
}
