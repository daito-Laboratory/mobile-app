# お知らせ機能 設計メモ

担当：植木

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/notification/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/notification/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/notification/` |
| DB | `db/init/01_schema.sql` の `notifications` |

送金を受け取ったときに、受け取った人へお知らせを出す。ホーム右上のベルに未読の件数を出し、ベルを押すとお知らせ一覧を開く。

## 1. 機能要件

| ID | 要件 | 備考 |
| --- | --- | --- |
| N-1 | 送金を受け取ると、受け取った人宛てのお知らせが1件できる | 送った人には出さない。お知らせの種類は今は「送金の受け取り」だけ |
| N-2 | ホーム右上のベルに未読の件数を出す | 0件なら出さない。10件以上は「9+」 |
| N-3 | ベルを押すとお知らせ一覧（`/notifications`）を開く | 新しい順、最大50件。「〇〇 さんから ¥1,000 を受け取りました」と日時 |
| N-4 | 一覧を開くと、自分宛ての未読をすべて既読にする | 開く前に未読だったものは、その画面では「新着」として目立たせる |

## 2. 非機能要件

| 区分 | 要件 | 実現方法 |
| --- | --- | --- |
| 一貫性 | 送金が取り消されたのにお知らせだけ残る、ということがない | お知らせの作成は送金と同じトランザクションで行う |
| 二重防止 | 1回の送金でお知らせが2件できない | 同じ `requestId` の再送ではお知らせを作らない。DB でも `notifications.transfer_id` を UNIQUE にする |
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
| POST | `/api/notifications/read-all` | `NotificationsPage.jsx` → `markAllNotificationsRead()` | `NotificationController.readAll()` → `NotificationService.markAllRead()` |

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
    "createdAt": "2026-12-22T10:55:00+09:00"
  }
]
```

### GET /api/notifications/unread-count — 未読の件数

```json
200 OK
{ "count": 1 }
```

### POST /api/notifications/read-all — すべて既読にする

本文なし。`204 No Content`。未読がなくても 204。

## 5. アーキテクチャ

```
[React] frontend/src/features/notification/（NotificationBell / NotificationsPage）
   │  notificationApi.js → api/client.js
   ▼  /api/notifications...
[Spring Boot] backend/src/main/java/com/mobileapp/backend/notification/
   ├─ NotificationController … URL
   ├─ NotificationService    … 作成・一覧・未読数・既読
   └─ NotificationRepository … notifications テーブル（一覧は transfers・users とつなぐ SQL）
   ▲
   └─ transfer/TransferService が送金の最後に notifyTransferReceived() を呼ぶ
```

### データ（`notifications`）

| 列 | 内容 |
| --- | --- |
| `id` | 連番 |
| `user_id` | お知らせを受け取る人（`users.id`） |
| `type` | 種類。今は `TRANSFER_RECEIVED` だけ |
| `transfer_id` | もとになった送金（`transfers.id`、UNIQUE）。送った人と金額はここからたどる |
| `read_at` | 既読にした日時。未読なら NULL |
| `created_at` | 作った日時 |

デモデータでは、`transfers` の受け取り側全員にお知らせを作る（12時間より前のものは既読）。alice は未読1件・既読1件になる。

## 6. 前提・未決事項

- **DB の変更**：`notifications` テーブルを追加した。既に DB を起動している人は `docker compose down -v && docker compose up -d` で作り直す（データは消える）。作り直さないと、バックエンドが起動時にエラーになるのではなく、送金とお知らせの API が 500 になる（JdbcTemplate で読むため）。
- 一覧は最大50件（`NotificationService.LIST_LIMIT`）。古いお知らせの削除はしていない。
- お知らせは画面を開いたときに取る。開いたままの画面に自動で届く（プッシュ通知・定期的な再取得）仕組みはない。
- チャージなど、送金の受け取り以外のお知らせは作らない。増やすときは `type` の CHECK 制約に値を足す。
