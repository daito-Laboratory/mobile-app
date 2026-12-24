// 担当: 植木（送金機能） 仕様: docs/transfer.md
import { api } from '../../api/client.js'

// 送金 API（仕様: docs/transfer.md）

// 送金相手の確認（ユーザーIDか電話番号）→ { userCode, displayName }（いなければ「ユーザーIDまたは電話番号が見つかりません」、自分なら「自分には送金できません」のエラー）
export function fetchRecipient(userCode) {
  return api.get(`/transfers/recipient?userCode=${encodeURIComponent(userCode.trim())}`)
}

// 取引したことがある相手（送金画面の「取引した相手」）→ [{ userCode, displayName }]（最近取引した順）
export function fetchPartners() {
  return api.get('/transfers/partners')
}

// ユーザーIDの入力補完候補 → [{ userCode, displayName }]
export function fetchRecipientSuggestions(prefix) {
  return api.get(`/transfers/recipients?prefix=${encodeURIComponent(prefix.trim())}`)
}

// 送金 → { id, receiver: { userCode, displayName }, amount, balance（送金後の自分の残高）, createdAt }
// requestId は確認画面ごとに1つ作る。同じ requestId で送り直しても送金は1回だけ
// memo は何のお金か（任意）。相手のお知らせと、2人の履歴に出る
export function sendTransfer({ receiverUserCode, amount, requestId, memo }) {
  return api.post('/transfers', { receiverUserCode, amount, requestId, memo })
}

// 画面側の入力チェックに使う上限（バックエンドの TransferService と同じ値）
export const MAX_TRANSFER_AMOUNT = 100000
export const MAX_MEMO_LENGTH = 30
