import { useState, useSyncExternalStore } from 'react'
import { avatarUrl, getAvatarVersion, subscribeAvatarVersion } from '../api/avatarApi.js'

// 利用者のアイコン。同じ人がどの画面でも同じ見た目になるよう、この部品にそろえる。
// userCode を渡すと、その人が決めたアイコン（絵文字・写真）を出す。決めていない人や、読み込めないときは表示名の頭文字。
// 名前と並べて使うので、読み上げはしない。large は設定画面の自分のアイコン用
export default function Avatar({ name, userCode, large = false }) {
  const version = useSyncExternalStore(subscribeAvatarVersion, getAvatarVersion)
  const src = userCode ? avatarUrl(userCode, version) : null
  const [loaded, setLoaded] = useState(null) // 読み込めた画像の URL
  const [failed, setFailed] = useState(null) // 読み込めなかった（決めていない）画像の URL

  return (
    <span className={large ? 'avatar avatar-large' : 'avatar'} aria-hidden="true">
      {/* 絵文字で始まる名前が壊れないよう、文字単位で取り出す */}
      {[...name][0]}
      {/* 画像は読み込めてから頭文字の上に重ねる（読み込み中や 404 のときは頭文字のまま） */}
      {src && failed !== src && (
        <img
          className={'avatar-image' + (loaded === src ? ' is-loaded' : '')}
          src={src}
          alt=""
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
        />
      )}
    </span>
  )
}
