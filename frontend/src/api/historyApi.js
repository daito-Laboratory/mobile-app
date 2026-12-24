// 担当: 小林（履歴） 仕様: docs/transfer.md の「履歴」
import { api } from './client.js'

// ログイン中ユーザーの履歴（送金と、まだ払われていない請求。新しい順）
// → [{ type: 'TRANSFER' | 'REQUEST'（未払いの請求）, id, direction: 'SENT'（払う側）| 'RECEIVED'（受け取る側）, partnerName, partnerUserCode, amount, createdAt,
//      requestStatus: 'PAID' | 'UNPAID' | null（請求と関係のない送金）, eventName（割り勘のイベント名。割り勘でなければ null） }]
export function fetchHistory() {
  return api.get('/transfers')
}
