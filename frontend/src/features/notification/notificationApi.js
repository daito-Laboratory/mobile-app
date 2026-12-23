// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { api } from '../../api/client.js'

// 自分宛てのお知らせ（新しい順、最大50件）
// → [{ id, type, sender: { userCode, displayName }, amount, read, createdAt, paymentRequest, group }]
//    type: 'TRANSFER_RECEIVED'（送金の受け取り。自分の請求への支払いなら paymentRequest が入り、それ以外は null）
//        / 'PAYMENT_REQUESTED'（請求が届いた。paymentRequest は { id, paid }）
//        / 'GROUP_ADDED'（グループに追加された。group は { id, name, joined }、amount は null）
export function fetchNotifications() {
  return api.get('/notifications')
}

// 未読の件数 → { count }
export function fetchUnreadCount() {
  return api.get('/notifications/unread-count')
}

// 自分宛ての未読をすべて既読にする（返事なし）
export function markAllNotificationsRead() {
  return api.post('/notifications/read-all')
}
