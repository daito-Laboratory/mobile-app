// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
import { useState } from 'react'

// 請求リンクの URL と、コピー・共有のボタン（共有はスマホなど、できる端末だけに出す）
export default function CopyLinkButtons({ url }) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    navigator.clipboard
      ?.writeText(url)
      .then(() => setCopied(true))
      .catch(() => {}) // コピーできなくても、URL を選んで手でコピーできるので何もしない
  }

  function handleShare() {
    navigator.share({ title: '請求リンク', url }).catch(() => {}) // 共有をやめたときも何もしない
  }

  return (
    <>
      <input className="payment-link-url" readOnly value={url} aria-label="請求リンクのURL"
        onFocus={(e) => e.target.select()} />
      <button className="button" type="button" onClick={handleCopy}>
        {copied ? 'コピーしました' : 'リンクをコピーする'}
      </button>
      {typeof navigator.share === 'function' && (
        <button className="button button-outline" type="button" onClick={handleShare}>共有する</button>
      )}
    </>
  )
}
