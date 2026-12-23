// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { useEffect, useState } from 'react'
import { isPhoneNumber } from '../../utils/userValidation.js'
import { fetchPartners, fetchRecipientSuggestions } from './transferApi.js'

// 入力してから検索するまで待つ時間（ミリ秒）。1文字ごとに問い合わせないようにする
const SEARCH_DELAY = 250

/**
 * 相手を選ぶ部品（PersonPicker）の中身：検索と、取引した相手。
 * 画面の側で持つので、金額の入力から戻っても、検索の文字と一覧が残る。
 * findByPhone：電話番号から相手を探す API（送金は fetchRecipient、請求は lookupUser）。描き直しのたびに新しい関数を作って渡さない
 */
export default function usePersonPicker(findByPhone) {
  const [partners, setPartners] = useState(null) // 取引したことがある相手。null は読み込み中
  const [partnersError, setPartnersError] = useState('')
  const [query, setQuery] = useState('')
  // 検索の結果。query は結果がどの入力に対するものか（入力が変わったら古い結果は出さない）
  const [search, setSearch] = useState({ query: '', results: [], error: '' })

  useEffect(() => {
    fetchPartners()
      .then(setPartners)
      .catch((e) => setPartnersError(e.message))
  }, [])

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
          next.results = [await findByPhone(trimmed)]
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
  }, [trimmed, findByPhone])

  return {
    query,
    setQuery,
    partners,
    partnersError,
    search,
    searching: trimmed !== '' && search.query !== trimmed, // 今の入力の結果が、まだ出ていない
    searched: trimmed !== '' && search.query === trimmed,
  }
}
