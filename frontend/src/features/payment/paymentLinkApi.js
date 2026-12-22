import { api } from '../../api/client.js'

// 請求リンク API（仕様: docs/payment-link.md）
// 返事はどちらも { token, userCode, displayName, amount, paid, mine }

const path = '/payment-links'

export const createLink = (body) => api.post(path, body)
export const fetchLink = (token) => api.get(`${path}/${encodeURIComponent(token)}`)
export const payLink = (token) => api.post(`${path}/${encodeURIComponent(token)}/pay`)

/** 相手に送る URL。今開いているアプリと同じ場所（公開先か localhost）になる。 */
export const linkUrl = (token) => `${window.location.origin}/pay/${token}`
