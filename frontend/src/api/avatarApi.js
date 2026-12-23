// アイコン API（仕様: docs/user-settings.md の「アイコン」）
import { api } from './client.js'

// アイコンの画像の URL。何も決めていない人は 404 になり、components/Avatar.jsx は頭文字を出す
// v：自分のアイコンを変えたときに増やす番号。URL が変わるので、ブラウザが覚えている古い画像を使わない
export function avatarUrl(userCode, v) {
  return `/api/users/${encodeURIComponent(userCode)}/avatar?v=${v}`
}

// 本人のアイコンの設定 → { type: 'INITIAL' | 'EMOJI' | 'IMAGE', emoji, color, updatedAt }
export function fetchAvatarSettings() {
  return api.get('/users/me/avatar-settings')
}

// 絵文字のアイコンにする（絵文字と色は features/avatar/avatarOptions.js の中から）
export function saveAvatarEmoji(emoji, color) {
  return api.put('/users/me/avatar', { emoji, color })
}

// 写真のアイコンにする（JPEG の Blob。features/avatar/AvatarEditor.jsx で正方形・小さくしてから渡す）
export function uploadAvatarImage(blob) {
  const form = new FormData()
  form.append('image', blob, 'avatar.jpg')
  return api.put('/users/me/avatar/image', form)
}

// 頭文字に戻す
export function resetAvatar() {
  return api.delete('/users/me/avatar')
}

// ---- アイコンの画像を取り直す合図（自分のアイコンを変えたら、どの画面のアイコンも新しくする） ----
let version = Date.now() // 画面を開くたびに新しい番号にして、前に開いたときの画像を使わない
const listeners = new Set()

export function getAvatarVersion() {
  return version
}

export function subscribeAvatarVersion(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function refreshAvatars() {
  version += 1
  listeners.forEach((listener) => listener())
}
