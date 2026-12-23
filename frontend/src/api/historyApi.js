// 担当: 小林（履歴） 仕様: docs/transfer.md の「履歴」
import { api } from './client.js'

// ログイン中ユーザーの送金履歴（新しい順）
// → [{ id, direction: 'SENT' | 'RECEIVED', partnerName, amount, createdAt, groupName }]（groupName はグループの割り勘の送金だけ。ほかは null）
export function fetchHistory() {
  return api.get('/transfers')
}
