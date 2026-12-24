import { api } from '../../api/client.js'

const path = '/payment-requests'

export const fetchPending = () => api.get(path)
// 自分が送った請求（IDで請求したもの、割り勘で送ったもの、請求リンク。新しい順。最大50件）
// → [{ type: 'REQUEST' | 'LINK', id, amount, createdAt, payer: { userCode, displayName }, paid,
//      split: { id, title, groupName }, payers: [{ userCode, displayName }] }]
//    REQUEST は payer と paid（割り勘で送ったものは split も）、LINK は payers（払った人）が入る。createdAt は記録のない古い請求では null
export const fetchSent = () => api.get(`${path}/sent`)
export const createRequest = (body) => api.post(path, body)
export const payRequest = (id, memo) => api.post(`${path}/${id}/pay`, memo ? { memo } : undefined)
