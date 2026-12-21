// ユーザー設定（新規登録・プロフィール編集）の入力チェック
// 文字数の上限は db/init/01_schema.sql の users テーブルに合わせている
// ※ ユーザーID（user_code）は自動で発行するので、入力チェックはない（utils/generateUserCode.js）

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
