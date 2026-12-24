import UserLabel from '../../components/UserLabel.jsx'
import { formatYen } from '../../utils/format.js'
import './payment.css'

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 請求リンクの行のアイコン（相手が決まっていないので、人のアイコンの代わりに鎖の絵）
function LinkLabel() {
  return (
    <span className="user-label">
      <span className="avatar request-row__link-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
        </svg>
      </span>
      <span className="user-label__text">
        <span className="user-label__name">リンクで請求</span>
        <span className="user-label__code">1人あたり</span>
      </span>
    </span>
  )
}

// 請求1件の行。送金画面の「請求一覧」（届いた請求）と、請求の「送った請求」で同じ形にする
//   上の段：相手（請求リンクなら鎖のアイコン）。割り勘の請求なら名前の横にイベント名のラベル（履歴と同じ形）
//           右に金額と状態（状態は送った請求だけ）
//   下の段：請求した日時、ほかに出すこと（notes）
// person：相手 { userCode, displayName }。null なら請求リンクの行
// status：{ text, done }（done なら緑）。渡さなければ出さない（届いた請求は未払いしか出ないので出さない）
// createdAt：請求した日時（記録のない古い請求は null）
// as：'button'（押すと onClick）か 'li'（見るだけ）
export default function PaymentRequestRow({
  as = 'li', person, amount, status, createdAt, split, notes = [], onClick, focused, buttonRef,
}) {
  const Root = as
  const details = notes.filter(Boolean)
  const badge = split && <span className="transaction-event">{split.title}</span>

  return (
    <Root
      type={as === 'button' ? 'button' : undefined}
      ref={buttonRef}
      className={'person request-row' + (focused ? ' is-focused' : '')}
      onClick={onClick}
    >
      {person ? <UserLabel user={person} badge={badge} /> : <LinkLabel />}
      <span className="request-row__right">
        <span className="person__amount">{formatYen(amount)}</span>
        {status && <span className={'request-status' + (status.done ? ' is-paid' : '')}>{status.text}</span>}
      </span>
      {(createdAt || details.length > 0) && (
        <span className="request-row__meta">
          {createdAt && <time dateTime={createdAt}>{dateTimeFormatter.format(new Date(createdAt))}</time>}
          {details.map((text) => <span key={text} className="request-row__detail">{text}</span>)}
        </span>
      )}
    </Root>
  )
}
