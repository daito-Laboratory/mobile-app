# ユーザー機能 設計メモ

担当：岩城

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/pages/`（LoginPage・SignupPage・SettingsPage）、`frontend/src/api/userApi.js` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/user/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/user/` |
| DB | `db/init/01_schema.sql` の `users` |

## 1. できること

| 機能 | 状態 |
| --- | --- |
| 自分のプロフィール（ユーザーID・表示名）を見る | API あり（設定画面で使用） |
| 表示名を変える（1〜50文字、前後の空白は取り除く） | API あり（設定画面で使用） |
| 新規登録・ログイン・ログアウト | 画面のみ。ログインの方式が決まってから作る |

## 2. API

ユーザーは `X-User-Id` ヘッダーで識別する（仮。`common/CurrentUser`）。
返事には内部の `users.id` と `password_hash` を入れない。

### GET /api/users/me — 自分のプロフィール

```json
200 OK
{ "userCode": "alice", "displayName": "Alice" }
```

### PUT /api/users/me/display-name — 表示名の変更

```json
リクエスト: { "displayName": "アリス" }
200 OK: { "userCode": "alice", "displayName": "アリス" }
```

### エラー

| ステータス | 場面 | message |
| --- | --- | --- |
| 400 | 表示名が空・51文字以上 | `表示名を入力してください` / `表示名は50文字以内にしてください` |
| 401 | `X-User-Id` がない | `ログインしてください` |
| 404 | ユーザーがいない | `ユーザーが見つかりません` |

## 3. アーキテクチャ

```
UserController   … URL と入力チェック（DisplayNameRequest）
UserService      … 業務ルール（表示名のチェック、見つからないときの 404）
UserRepository   … users テーブル（JPA）
User             … users テーブルの Entity
```

### 他の機能との連携

利用者を探すときは `UserService` を使う（`UserRepository` を直接使わない）。

| メソッド | 使っている機能 |
| --- | --- |
| `getUser(id)` | 送金（相手の表示）、ホーム（自分の表示） |
| `getUserByCode(userCode)` | 送金（相手を探す）。前後の空白は無視し、いなければ 404 `ユーザーIDが見つかりません` |
