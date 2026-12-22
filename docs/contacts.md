# 相手を選ぶ一覧

ユーザーIDを入力しなくても、名前とアイコンを押すだけで相手を選べるようにする共通の部品。

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/contacts/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/contact/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/contact/`、`e2e/tests/contacts.spec.js` |

## 1. 出す人

- 取引したことのある相手（送った・受け取った、`COMPLETED` のみ）と、同じグループの人だけ。**関係のない人は出さない。**
- 並び順は、取引の回数が多い順（同じなら最近の順）。そのあとに、取引のない同じグループの人を名前順で並べる。最大50人。
- テーブルは増やしていない。`transfers`・`group_members`・`users` を読み取るだけ。

## 2. 使っている画面

| 画面 | 選び方 |
| --- | --- |
| 送金（`/transfer`） | 1人。押すとユーザーIDの欄に入る |
| 個人への請求（`/payment/individual`） | 1人。押すとユーザーIDの欄に入り、確認で名前も出る |
| グループの作成（`/payment/groups`） | 何人でも。IDの入力と組み合わせてもよい |
| 参加中のグループへの追加 | 1人。すでに参加している人は出さない |

- はじめは8人まで並べ、残りは「ほかの人も表示する」で出す。選んでいる人をもう一度押すと外れる。
- はじめての相手には、これまでどおりユーザーIDの入力か[請求リンク](payment-link.md)を使う。
- 並べる人がいないときや、一覧を取れなかったときは何も出さず、IDの入力だけになる。

ホームの「よく取引する相手」（`docs/home.md`）は別の API のままで、変えていない。

## 3. API

### GET /api/contacts — 選べる相手の一覧

```json
200 OK
[
  { "userCode": "bob", "displayName": "Bob" }
]
```

ログインしていなければ 401（`ログインしてください`）。内部の `users.id` は返さない。
