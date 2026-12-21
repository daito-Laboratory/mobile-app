// バックエンドに API ができるまでの仮データ（ホーム画面の「よく取引する相手」用）。
// テーブル名・カラム名は db/init/01_schema.sql と完全に同じにしている。
// users は db/init/02_seed.sql と同じユーザー。transfers は画面確認用に追加したもの（seed には送金なし）。
// 残高（accounts）は残高 API（GET /api/balance）から本物を取るので、ここには置かない。

export const users = [
  { id: 1, user_code: 'alice', display_name: 'Alice' },
  { id: 2, user_code: 'bob', display_name: 'Bob' },
  { id: 3, user_code: 'carol', display_name: 'Carol' },
]

export const transfers = [
  { id: 1, sender_id: 1, receiver_id: 2, amount: 1000, status: 'COMPLETED', created_at: '2026-12-15T12:10:00+09:00' },
  { id: 2, sender_id: 1, receiver_id: 3, amount: 500, status: 'COMPLETED', created_at: '2026-12-16T19:45:00+09:00' },
  { id: 3, sender_id: 2, receiver_id: 1, amount: 2000, status: 'COMPLETED', created_at: '2026-12-18T08:20:00+09:00' },
  { id: 4, sender_id: 1, receiver_id: 2, amount: 1000, status: 'COMPLETED', created_at: '2026-12-19T12:00:00+09:00' },
  { id: 5, sender_id: 3, receiver_id: 1, amount: 500, status: 'FAILED', created_at: '2026-12-19T21:05:00+09:00' },
  { id: 6, sender_id: 1, receiver_id: 2, amount: 1000, status: 'COMPLETED', created_at: '2026-12-20T18:30:00+09:00' },
]
