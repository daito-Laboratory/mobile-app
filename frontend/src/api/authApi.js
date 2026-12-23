import { api } from './client.js'

// 新規登録・ログイン・ログアウト・プロフィール（ユーザー設定）の API 呼び出し

/** 新規登録。電話番号は必須。ユーザーIDはサーバーが自動で発行して返す（そのままログイン済みになる）。 @returns {Promise<{userCode: string, displayName: string}>} */
export function signup(displayName, phoneNumber, password) {
  return api.post('/auth/signup', { displayName, phoneNumber, password })
}

/** ログイン。loginId はユーザーIDか電話番号。違うと Error（message はそのまま画面に出せる）。 */
export function login(loginId, password) {
  return api.post('/auth/login', { userCode: loginId, password })
}

export function logout() {
  return api.post('/auth/logout')
}

/** ログイン中のユーザー。ログインしていなければ 401 の Error。phoneNumber は数字だけ（未登録なら null）。 @returns {Promise<{userCode: string, displayName: string, phoneNumber: string | null}>} */
export function fetchMe() {
  return api.get('/users/me')
}

export function updateDisplayName(displayName) {
  return api.put('/users/me', { displayName })
}

/** 電話番号の登録・変更。ほかの人が使っている番号なら Error（409）。 */
export function updatePhoneNumber(phoneNumber) {
  return api.put('/users/me/phone', { phoneNumber })
}

/** 送金・請求の相手を、ユーザーIDか電話番号で探す（完全一致）。いなければ Error（404）。 @returns {Promise<{userCode: string, displayName: string}>} */
export function lookupUser(query) {
  return api.get(`/users/lookup?query=${encodeURIComponent(query.trim())}`)
}
