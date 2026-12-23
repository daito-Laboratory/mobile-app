// 割り勘の API（仕様：docs/split.md）
import { api } from '../../api/client.js'

export const fetchSplits = (groupId) => api.get(`/groups/${groupId}/splits`)
export const createSplit = (groupId, title) => api.post(`/groups/${groupId}/splits`, { title })
export const fetchSplit = (id) => api.get(`/splits/${id}`)
// 自分が関わる割り勘の請求（新しい順）→ [{ id, direction: 'SENT'（払う）| 'RECEIVED'（受け取る）, partnerName, partnerUserCode, amount, paid, groupName, title, requestedAt, splitId }]
export const fetchMyRequests = () => api.get('/splits/requests')
export const addExpense = (id, expense) => api.post(`/splits/${id}/expenses`, expense)
export const updateExpense = (id, expenseId, expense) => api.put(`/splits/${id}/expenses/${expenseId}`, expense)
export const confirmSplit = (id) => api.post(`/splits/${id}/confirm`)
export const deleteExpense = (id, expenseId) => api.delete(`/splits/${id}/expenses/${expenseId}`)
// 勝負（おごる人をサーバーが決める）→ { kind, players: [{ person, place }], loser }。画面に出ている金額と割る人も送り、変わっていたら始めない
export const playGame = (id, expense, kind) =>
  api.post(`/splits/${id}/expenses/${expense.id}/game`, {
    kind,
    amount: expense.amount,
    participantUserCodes: expense.participants.map((p) => p.userCode),
  })

// 1つの支払いの上限（円）。サーバーの SplitController と同じ値
export const MAX_EXPENSE_AMOUNT = 1_000_000
