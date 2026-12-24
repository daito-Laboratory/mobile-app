// 担当: 山崎（残高機能） 仕様: docs/balance.md
import { api } from '../../api/client.js'

// 残高 API（仕様: docs/balance.md）

// 残高を取得 → { balance, updatedAt }
export function fetchBalance() {
  return api.get('/balance')
}

// チャージ → チャージ後の { balance, updatedAt }
export function chargeBalance(amount) {
  return api.post('/balance/charge', { amount })
}

// チャージ履歴（新しい順）→ [{ id, amount, balanceAfter（チャージ後の残高）, createdAt }]
export function fetchCharges() {
  return api.get('/balance/charges')
}

// 画面側の入力チェックに使う上限（バックエンドの BalanceService と同じ値）
export const MAX_CHARGE_AMOUNT = 100000
export const MAX_BALANCE = 1000000
