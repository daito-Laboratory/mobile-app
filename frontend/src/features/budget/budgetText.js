// 担当: 山崎（使いすぎ機能） 仕様: docs/budget.md

/** 金額を「12,345円」の形にする（使いすぎの表示は「¥」を使わず「円」にそろえる） */
export function formatEn(amount) {
  return `${Number(amount).toLocaleString('ja-JP')}円`
}

/** 上限の何%まで使ったか（端数は切り捨て。80%未満なのに「80%」と出さないため） */
export function usedPercent({ spent, monthlyLimit }) {
  return Math.floor((spent * 100) / monthlyLimit)
}

/** 今の状態を短い文にする。色が見分けにくい人にも伝わるよう、アイコンやバーの横に必ず出す */
export function statusMessage({ spent, monthlyLimit }) {
  if (monthlyLimit === null) return '上限が未設定です'
  if (spent > monthlyLimit) return `上限を${formatEn(spent - monthlyLimit)}超えています`
  if (spent === monthlyLimit) return '上限に達しました'
  return `あと${formatEn(monthlyLimit - spent)}`
}
