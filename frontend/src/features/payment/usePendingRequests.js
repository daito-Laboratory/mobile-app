import { useCallback, useRef, useState } from 'react'
import { useAutoRefresh } from '../../utils/useAutoRefresh.js'
import { fetchPending } from './paymentApi.js'

// 届いた請求（未払い）。下部タブの件数と「届いた請求」の一覧で同じものを使うため、Layout.jsx で1回だけ取る。
// pathname：画面を移ったときにも取り直すために渡す
export function usePendingRequests(pathname) {
  const [items, setItems] = useState([])
  const [loadError, setLoadError] = useState('')
  const latest = useRef(0)

  const reload = useCallback(async () => {
    // 支払いの前に始めた取得があとから届いても、支払い済みの請求を戻さないよう、最後の結果だけを使う
    const current = ++latest.current
    try {
      const data = await fetchPending()
      if (current !== latest.current) return
      setItems(data)
      setLoadError('')
    } catch (e) {
      if (current === latest.current) setLoadError(e.message)
    }
  }, [])

  useAutoRefresh(reload, pathname)

  return { items, loadError, reload }
}
