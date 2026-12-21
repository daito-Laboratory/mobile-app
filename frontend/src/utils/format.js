// 金額を「¥12,345」の形にする（送金・履歴でも使える）
export function formatYen(amount) {
  return `¥${Number(amount).toLocaleString('ja-JP')}`
}
