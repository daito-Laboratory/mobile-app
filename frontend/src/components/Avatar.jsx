// 利用者のアイコン（表示名の頭文字）。同じ人がどの画面でも同じ見た目になるよう、この部品にそろえる。
// 名前と並べて使うので、読み上げはしない。large は設定画面の自分のアイコン用
export default function Avatar({ name, large = false }) {
  return (
    <span className={large ? 'avatar avatar-large' : 'avatar'} aria-hidden="true">
      {/* 絵文字で始まる名前が壊れないよう、文字単位で取り出す */}
      {[...name][0]}
    </span>
  )
}
