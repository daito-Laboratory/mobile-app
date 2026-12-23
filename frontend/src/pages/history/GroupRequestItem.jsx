import { Link } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import { formatYen } from '../../utils/format.js'
import { formatDateTime } from './formatDateTime.js'

// 「グループの請求」の1行（請求された / 請求した、相手、グループとイベント、日時、金額、払ったか）。押すと割り勘を開く
export default function GroupRequestItem({ request }) {
  const content = (
    <>
      <Avatar name={request.partnerName} userCode={request.partnerUserCode} />
      <span className="transaction-details">
        <span className="transaction-direction">{request.direction === 'SENT' ? '請求された' : '請求した'}</span>
        <span className="transaction-partner">{request.partnerName}</span>
        <span className="transaction-group">{request.groupName}・{request.title}</span>
        <time className="transaction-date" dateTime={request.requestedAt}>{formatDateTime(request.requestedAt)}</time>
      </span>
      <span className="transaction-request">
        <span className="transaction-amount">{formatYen(request.amount)}</span>
        <span className={'request-status' + (request.paid ? ' is-paid' : '')}>{request.paid ? '支払い済み' : '未払い'}</span>
      </span>
    </>
  )
  // グループを抜けたあとは割り勘を開けないので、リンクにしない
  return (
    <li>
      {request.splitId === null ? (
        <div className="transaction-item">{content}</div>
      ) : (
        <Link className="transaction-item" to={`/payment/splits/${request.splitId}`}>{content}</Link>
      )}
    </li>
  )
}
