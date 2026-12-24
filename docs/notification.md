# お知らせ機能 設計メモ

担当：植木

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/notification/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/notification/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/notification/` |
| DB | `db/init/01_schema.sql` の `notifications` |

送金を受け取ったとき、[請求](payment-request.md)が届いたとき、[グループ](groups.md)に追加されたときに、その人へお知らせを出す。ホーム右上のベルに未読の件数を出し、ベルを押すとお知らせ一覧を開く。

## 1. 機能要件

| ID | 要件 | 備考 |
| --- | --- | --- |
| N-1 | 送金を受け取ると、受け取った人宛てのお知らせが1件できる | 送った人には出さない。自分の請求が支払われたときも、この1件にまとめる（「〇〇 さんから請求分の 1,000円 を受け取りました」）。送った人が内容を書いていれば、文の下に出す |
| N-2 | ホーム右上のベルに未読の件数を出す | すべてのお知らせの合計。0件なら出さない。10件以上は「9+」。ホームに戻ったときと、表示中は30秒ごとに取り直す |
| N-3 | ベルを押すとお知らせ一覧（`/notifications`）を開く | 新しい順、最大50件。「〇〇 さんから 1,000円 を受け取りました」と日時 |
| N-4 | お知らせは、中身まで見たら既読にする。押すと先へ進むもの（未払いの請求、参加中のグループ）は、押したときに既読にする。押しても進まないもの（送金の受け取り、支払い済みの請求、退会したグループ）は、一覧を開いたときに既読にする | 一覧を開いただけでは、先へ進めるお知らせはベルの件数に残る。開く前に未読だったものは、その画面では「新着」として目立たせる |
| N-5 | 1対1の請求が届くと、請求された人宛てのお知らせが1件できる | 「〇〇 さんから 500円 の請求」。押すと送金画面（`/transfer`）の「請求一覧」へ進み、その請求を目立たせる。支払ったあとは「支払い済み」と出し、押せない |
| N-6 | 請求を承認して支払うと、その請求のお知らせも既読になる | ベルを開かずに承認しても、件数が残らない。割り勘のイベントの削除で請求が取り消されると、その請求のお知らせも消える |
| N-7 | グループに追加されると、追加された人宛てのお知らせが1件できる | 「〇〇 さんがグループ「旅行」に追加しました」。グループの作成時と、あとからの追加の両方。追加した本人には出さない。押すとグループ画面（`/payment/groups`）のそのグループへ進む。退会したあとは押せない |

## 2. 非機能要件

| 区分 | 要件 | 実現方法 |
| --- | --- | --- |
| 一貫性 | 送金が取り消されたのにお知らせだけ残る、ということがない | お知らせの作成は送金と同じトランザクションで行う |
| 二重防止 | 1回の送金でお知らせが2件できない | 同じ `requestId` の再送ではお知らせを作らない。請求も、再送ではお知らせを作らない。DB でも `transfer_id` と `payment_request_id` を UNIQUE にする |
| セキュリティ | 自分宛てのお知らせしか見られない・既読にできない | ユーザーIDは URL ではなくログイン情報（`currentUser.id()`）から取る。送った人は `userCode`・`displayName` だけを返す |
| 応答性 | ホームを開くたびに件数を取っても重くない | 未読だけの部分インデックス（`idx_notifications_user_unread`） |

## 3. 画面

| URL | 画面 | ファイル |
| --- | --- | --- |
| `/` | ホーム右上のベル（未読の件数バッジ） | `frontend/src/features/notification/NotificationBell.jsx`（`pages/home/HomeHeader.jsx` に配置） |
| `/notifications` | お知らせ一覧 | `frontend/src/features/notification/NotificationsPage.jsx` |

下部タブには入れない（ホームのベルから開く）。API 呼び出しは `features/notification/notificationApi.js`、スタイルは同フォルダの `notification.css`。

## 4. API

ユーザーはログイン情報（Cookie のセッション）で識別する。ログインしていなければ 401（`ログインしてください`）。

| メソッド | URL | 呼び出し元（フロント） | 処理（バックエンド） |
| --- | --- | --- | --- |
| GET | `/api/notifications` | `NotificationsPage.jsx` → `fetchNotifications()` | `NotificationController.list()` → `NotificationService.getNotifications()` |
| GET | `/api/notifications/unread-count` | `NotificationBell.jsx` → `fetchUnreadCount()` | `NotificationController.unreadCount()` → `NotificationService.countUnread()` |
| POST | `/api/notifications/read-without-link` | `NotificationsPage.jsx` → `markNotificationsWithoutLinkRead()` | `NotificationController.readWithoutLink()` → `NotificationService.markReadWithoutLink()` |
| POST | `/api/notifications/{id}/read` | `NotificationsPage.jsx` → `markNotificationRead(id)` | `NotificationController.read()` → `NotificationService.markRead()` |

### GET /api/notifications — お知らせ一覧（新しい順、最大50件）

```json
200 OK
[
  {
    "id": 3,
    "type": "TRANSFER_RECEIVED",
    "sender": { "userCode": "bob", "displayName": "Bob" },
    "amount": 500,
    "read": false,
    "createdAt": "2026-12-22T10:55:00+09:00",
    "paymentRequest": null,
    "group": null,
    "memo": "昨日のランチ代"
  }
]
```

- `type`：`TRANSFER_RECEIVED`（送金の受け取り）、`PAYMENT_REQUESTED`（請求が届いた。`sender` は請求した人）、`GROUP_ADDED`（グループに追加された。`sender` は追加した人、`amount` は `null`）
- `paymentRequest`：請求が届いたときと、自分の請求が支払われたときに `{ "id": 7, "paid": false }` が入る。ほかは `null`
- `group`：グループに追加されたときに `{ "id": 9, "name": "旅行", "joined": true }` が入る。`joined` は今も参加しているか。ほかは `null`
- `memo`：送金の受け取りで、送った人が内容を書いたときに入る。ほかは `null`

### GET /api/notifications/unread-count — 未読の件数

```json
200 OK
{ "count": 1 }
```

### POST /api/notifications/read-without-link — 押しても進まないお知らせを既読にする

一覧を開いたときに呼ぶ。自分宛ての未読のうち、未払いの請求（`PAYMENT_REQUESTED` で、請求がまだ払われていない）と、参加中のグループ（`GROUP_ADDED` で、今もそのグループにいる）以外を既読にする。

本文なし。`204 No Content`。既読にするものがなくても 204。

### POST /api/notifications/{id}/read — お知らせを1件既読にする

押して先へ進むときに呼ぶ。本文なし。`204 No Content`。既読のものでも 204（既読にした日時は変えない）。

| エラー | ステータス | メッセージ |
| --- | --- | --- |
| そのお知らせがない、または自分宛てでない | 404 | `お知らせが見つかりません` |

## 5. アーキテクチャ

```
[React] frontend/src/features/notification/（NotificationBell / NotificationsPage）
   │  notificationApi.js → api/client.js
   ▼  /api/notifications...
[Spring Boot] backend/src/main/java/com/mobileapp/backend/notification/
   ├─ NotificationController … URL
   ├─ NotificationService    … 作成・一覧・未読数・既読
   └─ NotificationRepository … notifications テーブル（一覧は transfers・payment_requests・user_groups・users とつなぐ SQL）
   ▲
   ├─ transfer/TransferService が送金の最後に notifyTransferReceived() を呼ぶ
   ├─ payment/PaymentService が請求の作成で notifyPaymentRequested()、支払いで markPaymentRequestRead() を呼ぶ
   └─ groups/GroupService がグループの作成とメンバーの追加で notifyGroupAdded() を呼ぶ
```

### データ（`notifications`）

| 列 | 内容 |
| --- | --- |
| `id` | 連番 |
| `user_id` | お知らせを受け取る人（`users.id`） |
| `type` | 種類。`TRANSFER_RECEIVED`、`PAYMENT_REQUESTED`、`GROUP_ADDED` のどれか |
| `transfer_id` | もとになった送金（`transfers.id`、UNIQUE）。送った人と金額はここからたどる。ほかのお知らせでは NULL |
| `payment_request_id` | もとになった請求（`payment_requests.id`、UNIQUE）。請求した人と金額はここからたどる。ほかのお知らせでは NULL |
| `group_id` | 追加されたグループ（`user_groups.id`）。グループがなくなると、お知らせも消える。ほかのお知らせでは NULL |
| `added_by` | グループに追加した人（`users.id`）。ほかのお知らせでは NULL |
| `read_at` | 既読にした日時。未読なら NULL |
| `created_at` | 作った日時 |

デモデータでは、`transfers` の受け取り側全員にお知らせを作る（12時間より前のものは既読）。alice は未読1件・既読1件になる。

## 6. 前提・未決事項

- **DB の変更**：`notifications` テーブルを追加した。既に DB を起動している人は `docker compose down -v && docker compose up -d` で作り直す（データは消える）。作り直さないと、バックエンドが起動時にエラーになるのではなく、送金とお知らせの API が 500 になる（JdbcTemplate で読むため）。
- 一覧は最大50件（`NotificationService.LIST_LIMIT`）。古いお知らせの削除はしていない。
- お知らせ一覧は開いたときに取る。ベルの件数だけ、表示中に30秒ごとに取り直す。プッシュ通知はない。
- 請求のお知らせができる前（V5 より前）に届いた請求には、お知らせがない。送金画面の「請求一覧」には出る。
- グループのお知らせができる前（V7 より前）に追加された人には、お知らせがない。
- チャージなど、ほかのお知らせは作らない。増やすときは `type` と `notifications_source_check` の CHECK 制約を直す。
