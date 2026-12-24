// 担当: 植木（送金機能） 仕様: docs/transfer.md
import UserLabel from '../../components/UserLabel.jsx'
import { formatYen } from '../../utils/format.js'
import './transfer.css'

// 相手1人分の行（アイコン・表示名・ユーザーID、右に金額）
export default function PersonButton({ person, amount, focused, buttonRef, onClick }) {
  return (
    <button
      type="button"
      ref={buttonRef}
      className={'person' + (focused ? ' is-focused' : '')}
      onClick={onClick}
    >
      <UserLabel user={person} />
      {amount !== undefined && <span className="person__amount">{formatYen(amount)}</span>}
    </button>
  )
}
