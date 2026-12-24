// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useState } from 'react'
import { fetchPartners } from './transferApi.js'
import useRecipientSearch from './useRecipientSearch.js'

/**
 * 相手を選ぶ部品（PersonPicker）の中身：検索と、取引した相手。
 * 画面の側で持つので、金額の入力から戻っても、検索の文字と一覧が残る。
 * findByPhone：電話番号から相手を探す API（送金は fetchRecipient、請求は lookupUser）。描き直しのたびに新しい関数を作って渡さない
 */
export default function usePersonPicker(findByPhone) {
  const [partners, setPartners] = useState(null) // 取引したことがある相手。null は読み込み中
  const [partnersError, setPartnersError] = useState('')
  const [query, setQuery] = useState('')
  const search = useRecipientSearch(query, findByPhone)

  useEffect(() => {
    fetchPartners()
      .then(setPartners)
      .catch((e) => setPartnersError(e.message))
  }, [])

  return {
    query,
    setQuery,
    partners,
    partnersError,
    search,
    searching: query.trim() !== '' && !search,
    searched: Boolean(search),
  }
}
