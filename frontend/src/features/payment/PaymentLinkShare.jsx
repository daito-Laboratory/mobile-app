import { useState } from 'react'
import { formatYen } from '../../utils/format.js'
import { linkUrl } from './paymentLinkApi.js'

// 請求リンクを送る部品（LINE で送る・コピー・スマホの共有メニュー）
export default function PaymentLinkShare({ link }) {
  const [notice, setNotice] = useState('')
  const url = linkUrl(link.token)
  const message = `${link.displayName}さんから ${formatYen(link.amount)} の請求です。リンクを開いて確認してください。`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setNotice('リンクをコピーしました')
    } catch {
      setNotice('コピーできませんでした。上のリンクを長押しか選択でコピーしてください')
    }
  }

  function share() {
    // 共有メニューを閉じただけでもエラーになるので、何もしない
    navigator.share({ text: message, url }).catch(() => {})
  }

  return (
    <>
      <p className="payment-link-url">{url}</p>
      <a className="button" target="_blank" rel="noreferrer"
        href={`https://line.me/R/share?text=${encodeURIComponent(`${message}\n${url}`)}`}>
        LINEで送る
      </a>
      <button className="button button-outline" type="button" onClick={copy}>リンクをコピー</button>
      {navigator.share && (
        <button className="button button-outline" type="button" onClick={share}>ほかのアプリで送る</button>
      )}
      {notice && <p role="status">{notice}</p>}
    </>
  )
}
