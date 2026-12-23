const formatter = new Intl.DateTimeFormat('ja-JP', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Tokyo',
})

// 履歴の日時（日本時間。例：2026/12/20 21:00）
export const formatDateTime = (value) => formatter.format(new Date(value))
