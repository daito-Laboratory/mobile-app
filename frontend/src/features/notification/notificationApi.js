// 担当: 植木（お知らせ） 仕様: docs/notification.md
import { api } from '../../api/client.js'

// 自分宛てのお知らせ（新しい順、最大50件）
// → [{ id, type: 'TRANSFER_RECEIVED', sender: { userCode, displayName }, amount, read, createdAt }]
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
