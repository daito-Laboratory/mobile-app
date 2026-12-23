// ユーザー設定（新規登録・プロフィール編集）の入力チェック
// 文字数の上限は db/init/01_schema.sql の users テーブルに合わせている
// ※ ユーザーID（user_code）は自動で発行するので、入力チェックはない（バックエンドが発行する）

export const DISPLAY_NAME_MAX = 50 // users.display_name VARCHAR(50)
export const PASSWORD_MIN = 8

// エラーがあればメッセージ、なければ空文字を返す
export function validateDisplayName(value) {
  const name = value.trim()
  if (name === '') return '表示名を入力してください'
  if (name.length > DISPLAY_NAME_MAX) return `表示名は${DISPLAY_NAME_MAX}文字以内にしてください`
  return ''
}

export function validatePassword(value) {
  if (value === '') return 'パスワードを入力してください'
  if (value.length < PASSWORD_MIN) return `パスワードは${PASSWORD_MIN}文字以上にしてください`
  return ''
}

export function validatePasswordConfirm(password, confirm) {
  if (confirm === '') return '確認のため、もう一度パスワードを入力してください'
  if (password !== confirm) return 'パスワードが一致しません'
  return ''
}

// 電話番号：ハイフン・空白・全角数字があってもよい。数字だけにして、0から始まる10〜11桁かを見る（DB の users.phone_number と同じ形）
export function normalizePhoneNumber(value) {
  return value
    .normalize('NFKC')
    .replace(/[\s()\-‐‑–—−ー]/g, '')
}

export function isPhoneNumber(value) {
  return /^0[0-9]{9,10}$/.test(normalizePhoneNumber(value))
}

export function validatePhoneNumber(value) {
  if (value.trim() === '') return '電話番号を入力してください'
  if (!isPhoneNumber(value)) return '電話番号は0から始まる10桁か11桁で入力してください'
  return ''
}

// 画面に出すときの形（09012345678 → 090-1234-5678、10桁は 03-1234-5678 の形）
export function formatPhoneNumber(digits) {
  if (!digits) return ''
  if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
  return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`
}
