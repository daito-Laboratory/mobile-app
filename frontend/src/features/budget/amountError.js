// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { formatYen } from '../../utils/format.js'
import { MAX_AMOUNT } from './budgetApi.js'

/** 金額の入力欄のエラー文。正しいときと未入力のときは空文字 */
export function amountError(text) {
  if (text === '') return ''
  const value = Number(text)
  if (!Number.isInteger(value) || value < 1) return '1円以上の整数で入力してください'
  if (value > MAX_AMOUNT) return `${formatYen(MAX_AMOUNT)}以下で入力してください`
  return ''
}
