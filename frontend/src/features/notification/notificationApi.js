// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { api } from '../../api/client.js'

// 自分宛てのお知らせ（新しい順、最新50件とそれ以前の未読）
// → [{ id, type, sender: { userCode, displayName }, amount, memo, read, createdAt, paymentRequest, group }]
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

// お知らせを1件既読にする（返事なし）
export function markNotificationRead(id) {
  return api.post(`/notifications/${id}/read`)
}
