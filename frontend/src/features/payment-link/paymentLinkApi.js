// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
// だれに・いくらかは DB に保存し、URL にはリンクの番号だけを入れる（例：/pay/123）
import { api } from '../../api/client.js'

/** 請求リンクを作る（amount は1人あたりの金額） @returns {Promise<{id: number}>} */
export const createPaymentLink = (amount, memo) => api.post('/payment-links', { amount, memo })

/**
 * 請求リンクの内容（DB から読む）
 * @returns {Promise<{userCode: string, displayName: string, amount: number, mine: boolean, paid: boolean, memo: string | null}>}
 */
export const fetchPaymentLink = (id) => api.get(`/payment-links/${encodeURIComponent(id)}`)

/** 請求リンクの金額を払う（作った人へ送金する。もう払っていれば何もしない） */
export const payPaymentLink = (id, memo) => api.post(`/payment-links/${encodeURIComponent(id)}/pay`, memo ? { memo } : undefined)

/** 相手に送る URL */
export const paymentLinkUrl = (id) => `${window.location.origin}/pay/${id}`
