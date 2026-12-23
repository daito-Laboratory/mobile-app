import { useEffect } from 'react'

const INTERVAL_MS = 30000

// 画面を出したとき、ほかのアプリから戻ったとき、表示中は30秒ごとに refresh を呼ぶ。
// refresh は useCallback で包んで渡す。key が変わったときにも呼び直す
export function useAutoRefresh(refresh, key) {
  useEffect(() => {
    const run = () => {
      if (!document.hidden) refresh()
    }
    run()
    const timer = setInterval(run, INTERVAL_MS)
    window.addEventListener('focus', run)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', run)
    }
  }, [refresh, key])
}
