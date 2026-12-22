import { api } from './client.js'

// 新規登録・ログイン・ログアウト・プロフィール（ユーザー設定）の API 呼び出し

/** 新規登録。ユーザーIDはサーバーが自動で発行して返す（そのままログイン済みになる）。 @returns {Promise<{userCode: string, displayName: string}>} */
export function signup(displayName, password) {
  return api.post('/auth/signup', { displayName, password })
}

/** ログイン。ID かパスワードが違うと Error（message はそのまま画面に出せる）。 */
export function login(userCode, password) {
  return api.post('/auth/login', { userCode, password })
}

export function logout() {
  return api.post('/auth/logout')
}

/** ログイン中のユーザー。ログインしていなければ 401 の Error。 @returns {Promise<{userCode: string, displayName: string}>} */
export function fetchMe() {
  return api.get('/users/me')
}

export function updateDisplayName(displayName) {
  return api.put('/users/me', { displayName })
}
