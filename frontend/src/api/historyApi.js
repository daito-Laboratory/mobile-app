// 担当: 小林（履歴） 仕様: docs/transfer.md の「履歴」
import { api } from './client.js'

// ログイン中ユーザーの送金履歴（新しい順）
// → [{ id, direction: 'SENT' | 'RECEIVED', partnerName, partnerUserCode, amount, createdAt, eventName（グループの割り勘のイベント名。割り勘でなければ null）, memo（送った人が書いた内容。なければ null） }]
export function fetchHistory() {
  return api.get('/transfers')
}
