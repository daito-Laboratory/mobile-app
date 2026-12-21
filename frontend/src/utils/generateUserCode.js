// ユーザーIDの自動発行
// 本番はバックエンドが発行し、重複していたら作り直す。API ができるまでは画面側で仮に作る。
// 形式は半角英小文字・数字の8文字で、DB の users.user_code（30文字まで）に収まる。

// 読み間違えやすい i / l / o / 0 / 1 は使わない（送金相手にIDを伝えるときのため）
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
export const USER_CODE_LENGTH = 8

export function generateUserCode() {
  // 乱数の偏りが出ないよう、256 を ALPHABET の長さで割り切れる範囲だけ使う
  const limit = 256 - (256 % ALPHABET.length)
  let code = ''
  while (code.length < USER_CODE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(USER_CODE_LENGTH))) {
      if (byte < limit && code.length < USER_CODE_LENGTH) {
        code += ALPHABET[byte % ALPHABET.length]
      }
    }
  }
  return code
}
