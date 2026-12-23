// 読み込み中の表示。どの画面でもこの部品を使う（使い分けは docs/design.md の「読み込み中の表示」）
// どれも、0.3秒たっても届かないときだけ見えるようにしてある（index.css）

// グレーの枠。名前や金額など、あとから届く値の場所に置く。幅は届く値に近い長さにする（例：'6em'）
export function Skeleton({ width }) {
  return <span className="skeleton" style={{ width }} role="img" aria-label="読み込み中" />
}

// アイコン（components/Avatar.jsx）の場所に置く、丸いグレーの枠
export function SkeletonAvatar({ large = false }) {
  return <span className={large ? 'skeleton skeleton-avatar skeleton-avatar-large' : 'skeleton skeleton-avatar'} aria-hidden="true" />
}

// 一覧の場所に置く、行の形のグレーの枠
export function SkeletonList({ rows = 3 }) {
  return (
    <div role="status" aria-label="読み込み中">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-row" aria-hidden="true">
          <SkeletonAvatar />
          <div className="skeleton-row-text">
            <span className="skeleton" style={{ width: '60%' }} />
            <span className="skeleton" style={{ width: '40%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// くるくる。何を出すかが、データが届くまで決まらないときに使う。fullScreen は画面の真ん中に出す
export function Spinner({ fullScreen = false }) {
  return (
    <div className={fullScreen ? 'loading loading-full' : 'loading'} role="status">
      <span className="spinner" aria-hidden="true" />
      <span>読み込み中…</span>
    </div>
  )
}
