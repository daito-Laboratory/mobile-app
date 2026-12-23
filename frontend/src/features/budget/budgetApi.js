// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { api } from '../../api/client.js'

/**
 * @typedef {'UNSET' | 'OK' | 'CAUTION' | 'WARNING'} BudgetStatus
 *   上限が未設定 / 80%未満 / 80%以上（注意） / 上限に達した・超えた（使いすぎ）
 *
 * @typedef {Object} Budget
 * @property {string} month               集計している月（例: 2026-12）
 * @property {number | null} monthlyLimit 月の上限（未設定なら null）
 * @property {number} spent               今月の使用金額（送金の合計）
 * @property {BudgetStatus} status
 */

/** 今月の使用金額と上限 @returns {Promise<Budget>} */
export function fetchBudget() {
  return api.get('/budget')
}

/** amount 円を送金したあとの使用金額と状態（送金はしない） @returns {Promise<Budget>} */
export function previewBudget(amount) {
  return api.get(`/budget/preview?amount=${encodeURIComponent(amount)}`)
}

/** 月の上限を設定・変更 → 変更後の Budget @returns {Promise<Budget>} */
export function updateBudgetLimit(monthlyLimit) {
  return api.put('/budget', { monthlyLimit })
}

// 画面側の入力チェックに使う上限の最大（バックエンドの BudgetService.MAX_AMOUNT と同じ値）
export const MAX_AMOUNT = 1000000
