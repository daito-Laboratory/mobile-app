// 担当: 加茂（ホーム） 仕様: docs/home.md
import { api } from './client.js'

// ホーム画面のデータ（残高以外）。
// 残高は残高機能の API（features/balance/balanceApi.js の fetchBalance）を使う。

/**
 * @typedef {Object} FrequentPartner
 * @property {string} userCode      users.user_code（送金相手を探す公開ID）
 * @property {string} displayName   users.display_name
 * @property {number} transferCount 自分との送金の回数（送った + 受け取った）
 *
 * @typedef {Object} HomeData
 * @property {{ userCode: string, displayName: string }} user  ログイン中のユーザー
 * @property {FrequentPartner[]} frequentPartners  よく取引する相手（多い順、最大5人）
 */

/** @returns {Promise<HomeData>} */
export function fetchHome() {
  return api.get('/home')
}
