// アイコンの右上に重ねる件数（お知らせのベル、下部タブの送金）。0件なら出さない。
// 重ねる側の要素に position: relative を付ける。読み上げの名前は、重ねる側で付ける
export default function CountBadge({ count }) {
  if (!count) return null
  return (
    <span className="count-badge" aria-hidden="true">
      {count > 9 ? '9+' : count}
    </span>
  )
}
