// アイコンに選べる絵文字と背景の色。バックエンドの user/AvatarOptions.java と同じものにそろえる（それ以外はサーバーが断る）
export const AVATAR_EMOJIS = [
  '😀', '😎', '🥳', '🤗', '🐱', '🐶', '🐻', '🐼',
  '🐰', '🦊', '🐸', '🐧', '🌸', '🌻', '🍀', '⭐',
  '🍙', '🍓', '⚽', '🎮',
]

export const AVATAR_COLORS = [
  { value: '#e60012', name: '赤' },
  { value: '#f97316', name: 'オレンジ' },
  { value: '#eab308', name: '黄色' },
  { value: '#22c55e', name: '緑' },
  { value: '#0ea5e9', name: '水色' },
  { value: '#6366f1', name: '青紫' },
  { value: '#ec4899', name: 'ピンク' },
  { value: '#64748b', name: 'グレー' },
]

// 写真は正方形に切り抜いて、この大きさ（ピクセル）の JPEG にしてから送る
export const AVATAR_IMAGE_SIZE = 256
// サーバーが受け取る大きさの上限（user/AvatarService.MAX_IMAGE_BYTES と同じ）
export const AVATAR_IMAGE_MAX_BYTES = 200000
