// ホーム画面のデータ取得（残高以外）。
// 残高は残高機能の API（features/balance/balanceApi.js の fetchBalance）を使う。
// ログイン中のユーザーは API（GET /api/users/me）から取る。よく取引する相手は、まだ API がないので mockDb.js から組み立てている
// （mockDb にいないユーザー、たとえば新規登録した人では空になる）。
// バックエンドに API ができたら、fetchHome の中身を `return api.get('/home')`（api/client.js）に
// 置き換えるだけでよいよう、返す形（下の HomeData）は API のレスポンスとして想定している形にしている。

import { fetchMe } from './authApi.js'
import { transfers, users } from './mockDb.js'

const FREQUENT_PARTNER_LIMIT = 5

/**
 * @typedef {Object} FrequentPartner
 * @property {number} userId        users.id
 * @property {string} userCode      users.user_code（送金相手を探す公開ID）
 * @property {string} displayName   users.display_name
 * @property {number} transferCount 自分との成功した送金の回数（送った + 受け取った）
 *
 * @typedef {Object} HomeData
 * @property {{ userCode: string, displayName: string }} user  ログイン中のユーザー
 * @property {FrequentPartner[]} frequentPartners  よく取引する相手（多い順）
 */

/** @returns {Promise<HomeData>} */
export async function fetchHome() {
  const me = await fetchMe()
  const mock = users.find((u) => u.user_code === me.userCode) // 仮データ上の同じユーザー（いなければ相手は空）

  return {
    user: { userCode: me.userCode, displayName: me.displayName },
    frequentPartners: mock ? findFrequentPartners(mock.id) : [],
  }
}

// バックエンドで書く想定の SQL と同じ処理:
//
//   SELECT u.id, u.user_code, u.display_name, COUNT(*) AS transfer_count
//   FROM transfers t
//   JOIN users u
//     ON u.id = CASE WHEN t.sender_id = :me THEN t.receiver_id ELSE t.sender_id END
//   WHERE (t.sender_id = :me OR t.receiver_id = :me)
//     AND t.status = 'COMPLETED'
//   GROUP BY u.id, u.user_code, u.display_name
//   ORDER BY transfer_count DESC, MAX(t.created_at) DESC
//   LIMIT 5;
function findFrequentPartners(myId) {
  const stats = new Map() // 相手の users.id -> { count, lastAt }

  for (const t of transfers) {
    if (t.status !== 'COMPLETED') continue
    if (t.sender_id !== myId && t.receiver_id !== myId) continue

    const partnerId = t.sender_id === myId ? t.receiver_id : t.sender_id
    const s = stats.get(partnerId) ?? { count: 0, lastAt: '' }
    s.count += 1
    if (t.created_at > s.lastAt) s.lastAt = t.created_at
    stats.set(partnerId, s)
  }

  return [...stats.entries()]
    .sort(([, a], [, b]) => b.count - a.count || b.lastAt.localeCompare(a.lastAt))
    .slice(0, FREQUENT_PARTNER_LIMIT)
    .map(([partnerId, s]) => {
      const u = users.find((x) => x.id === partnerId)
      return {
        userId: u.id,
        userCode: u.user_code,
        displayName: u.display_name,
        transferCount: s.count,
      }
    })
}
