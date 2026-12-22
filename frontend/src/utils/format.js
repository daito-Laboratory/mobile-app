// 金額を「¥12,345」の形にする（送金・履歴でも使える）
export function formatYen(amount) {
  return `¥${Number(amount).toLocaleString('ja-JP')}`
}

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 日時を「2026/12/21 15:00」の形にする
export function formatDateTime(iso) {
  return dateTimeFormatter.format(new Date(iso))
}

// 利用者を「みお（@mio）さん」の形にする（同じ名前の人がいるので、送金や請求の相手はIDも出す）
export function formatUser({ displayName, userCode }) {
  return `${displayName}（@${userCode}）さん`
}
