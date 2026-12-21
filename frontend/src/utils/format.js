// 金額（円・整数）を "1,000" の形にする
export function formatYen(amount) {
  return amount.toLocaleString('ja-JP')
}
