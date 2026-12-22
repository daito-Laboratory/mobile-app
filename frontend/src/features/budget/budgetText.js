// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md
import { formatYen } from '../../utils/format.js'

/** 上限の何%まで使ったか（端数は切り捨て。80%未満なのに「80%」と出さないため） */
export function usedPercent({ spent, monthlyLimit }) {
  return Math.floor((spent * 100) / monthlyLimit)
}

/** 今の状態を文にする。色が見分けにくい人にも伝わるよう、アイコンやバーの横に必ず出す */
export function statusMessage(budget) {
  const { spent, monthlyLimit, status } = budget
  switch (status) {
    case 'UNSET':
      return '上限を設定すると、使いすぎをお知らせします'
    case 'CAUTION':
      return `注意：上限の${usedPercent(budget)}%を使いました（あと${formatYen(monthlyLimit - spent)}）`
    case 'WARNING':
      return spent > monthlyLimit
        ? `使いすぎ：上限を${formatYen(spent - monthlyLimit)}超えています`
        : '使いすぎ：上限に達しました'
    default:
      return `あと${formatYen(monthlyLimit - spent)}使えます`
  }
}
