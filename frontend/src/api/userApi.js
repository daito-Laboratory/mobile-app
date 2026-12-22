// 担当: 岩城（ユーザー設定） 仕様: docs/user.md
import { api } from './client.js'

// ログイン中ユーザーのプロフィール → { userCode, displayName }
export function fetchMe() {
  return api.get('/users/me')
}

// 表示名を変える → 変更後の { userCode, displayName }
export function changeDisplayName(displayName) {
  return api.put('/users/me/display-name', { displayName })
}
