// 金額を「12,345円」の形にする（金額の表示はすべてこれを使い、「¥」は使わない）
export function formatYen(amount) {
  return `${Number(amount).toLocaleString('ja-JP')}円`
}
