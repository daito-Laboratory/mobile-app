# 残高機能 設計メモ

担当：山崎

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/balance/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/balance/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/balance/` |
| 共通部分（他機能も使う） | `backend/.../common/CurrentUser.java`, `common/ValidationErrorHandler.java`, `frontend/src/utils/format.js` |

残高の表示とチャージ（仮想残高の追加）を扱う。実際の決済サービスとの連携はしない。

## 1. 機能要件

| ID | 要件 | 備考 |
| --- | --- | --- |
| B-1 | ログイン中ユーザーの残高をホーム画面に表示する | `12,345円` 形式 |
| B-2 | チャージ画面で金額を指定して残高を増やせる | 金額ボタン（1,000 / 3,000 / 5,000 / 10,000円）か直接入力 |
| B-3 | チャージ金額は 1円以上 100,000円以下の整数 | 画面とサーバーの両方でチェック |
| B-4 | チャージ後の残高は 1,000,000円まで | 超える場合はエラーを表示し、残高は変えない |
| B-5 | チャージ完了後、チャージ額と新しい残高を表示する | 共通の完了の表示（`components/Complete.jsx`）を使う |
| B-6 | 送金機能に「残高を減らす / 増やす」処理を提供する | 残高不足なら送金を止める |
| B-7 | 残高画面でチャージ履歴（金額・日時・チャージ後の残高）を見られる | 新しい順。機能を足す前のチャージは記録がないので出ない |

## 2. 非機能要件

| 区分 | 要件 | 実現方法 |
| --- | --- | --- |
| 正確性 | 残高がマイナスにならない・計算が食い違わない | 残高の増減は UPDATE 文1回で行い、条件（残高 ≥ 金額 など）を WHERE に入れる。DB 側でも `CHECK (balance >= 0)` |
| 同時実行 | 同時にチャージ・送金されても残高が正しい | 上と同じ。10件同時チャージで上限を超えないことを確認済み |
| 一貫性 | 送金で「引いたのに足されない」が起きない | 出金と入金を同じトランザクション内で実行（失敗時は両方取り消し） |
| 二重操作防止 | ボタン連打で二重チャージしない | 送信中はボタンを無効化 |
| 金額の扱い | 端数・誤差が出ない | 円の整数（`BIGINT` / `long`）で扱い、小数は使わない |
| 応答性 | 画面表示・チャージは体感ですぐ（目安 1秒以内） | 1テーブル1行の参照・更新のみ |
| セキュリティ | 自分の残高しか見られない・変えられない | ユーザーIDは URL ではなくログイン情報（セッション）から取る |
| 保守性 | 他メンバーが読める・テストしやすい | Controller / Service / Repository の3層。Service のテストは DB なしで動く |

## 3. 画面

| URL | 画面 | ファイル |
| --- | --- | --- |
| `/` | ホームの残高カード（残高 + チャージボタン） | `frontend/src/features/balance/BalanceCard.jsx`（`HomePage` に配置） |
| `/balance` | 残高画面（左上のホームへ戻る矢印、残高・最終更新・更新ボタン、チャージ/送金への入口、あとチャージできる金額、チャージ履歴。下部タブは出ない） | `frontend/src/features/balance/BalancePage.jsx`（ホームの残高カードの「詳細」から） |
| `/charge` | チャージ（左上のホームへ戻る矢印、入力 → 完了表示。下部タブは出ない） | `frontend/src/features/balance/ChargePage.jsx` |

API 呼び出しは `frontend/src/features/balance/balanceApi.js`、スタイルは同フォルダの `balance.css`、金額表示は `frontend/src/utils/format.js` の `formatYen`。

## 4. API

ユーザーはログイン情報（Cookie のセッション。`users.id` を持つ）で識別する。ログインは `POST /api/auth/login`（`user/AuthController`）。

接続先：ブラウザからは `http://localhost:5173/api/...`（Vite）にリクエストし、`vite.config.js` の proxy で `http://localhost:8080/api/...`（Spring Boot）に転送される。curl などで直接叩くときは `http://localhost:8080` を使う。

| メソッド | URL | 呼び出し元（フロント） | 処理（バックエンド） |
| --- | --- | --- | --- |
| GET | `/api/balance` | `BalanceCard.jsx`・`ChargePage.jsx` → `balanceApi.js` の `fetchBalance()` | `BalanceController.get()` → `BalanceService.getAccount()` |
| POST | `/api/balance/charge` | `ChargePage.jsx` → `balanceApi.js` の `chargeBalance(amount)` | `BalanceController.charge()` → `BalanceService.charge()` |
| GET | `/api/balance/charges` | `BalancePage.jsx` → `balanceApi.js` の `fetchCharges()` | `BalanceController.charges()` → `BalanceService.getCharges()` |

### GET /api/balance — 残高取得

```json
200 OK
{ "balance": 10000, "updatedAt": "2026-12-21T15:00:00+09:00" }
```

### POST /api/balance/charge — チャージ

```json
リクエスト: { "amount": 1000 }
200 OK（チャージ後の残高）: { "balance": 11000, "updatedAt": "..." }
```

### GET /api/balance/charges — チャージ履歴

ログイン中ユーザーのチャージを新しい順に返す。`balanceAfter` はチャージ直後の残高。

```json
200 OK
[{ "id": 1, "amount": 3000, "balanceAfter": 13000, "createdAt": "2026-12-24T12:00:00+09:00" }]
```

### チャージのリクエストの流れ

1. ユーザーがチャージ画面（`/charge`、`features/balance/ChargePage.jsx`）で金額を選ぶか入力し、「チャージする」を押す
2. `ChargePage` が `chargeBalance(金額)`（`features/balance/balanceApi.js`）を呼ぶ
3. `api/client.js` が `POST /api/balance/charge` を送る（ログイン中の Cookie はブラウザが自動で付ける）。本文は `{"amount": 金額}`
4. バックエンドの `BalanceController.charge()` が、入力チェック（`ChargeRequest`：1〜100,000円）をしてから `CurrentUser.id()` でログイン中のユーザーIDを読み、`BalanceService.charge(ユーザーID, 金額)` を呼ぶ
5. `BalanceService` が `AccountRepository.addBalance()` で `accounts` テーブルを更新する（上限 1,000,000円を超える場合は更新しないで 422）。同じトランザクションの中で、`ChargeRepository.insert()` が `charges` に金額とチャージ後の残高を記録する
6. チャージ後の残高を返し、画面に完了と新しい残高を表示する

curl で試す例：

```bash
# 先にログインして Cookie を保存する（デモユーザー alice のパスワードは password123）
curl -c cookie.txt http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" -d '{"userCode": "alice", "password": "password123"}'
curl -b cookie.txt http://localhost:8080/api/balance
curl -b cookie.txt -X POST http://localhost:8080/api/balance/charge \
  -H "Content-Type: application/json" -d '{"amount": 1000}'
```

### エラー

本文は Spring Boot 標準の形式で、画面に出す文言は `message` に入る。

| ステータス | 場面 | message の例 |
| --- | --- | --- |
| 400 | 金額が未入力・範囲外 | `1回のチャージは100,000円までです` |
| 401 | ログインしていない（セッションがない） | `ログインしてください` |
| 404 | 口座がない | `口座が見つかりません` |
| 422 | 残高上限を超える / 残高不足（送金時） | `残高の上限（1,000,000円）を超えるためチャージできません` |

## 5. アーキテクチャ

```
[React] frontend/src/features/balance/（BalanceCard / ChargePage）
   │  features/balance/balanceApi.js → api/client.js（ログインの Cookie は自動で付く）
   ▼  /api/...（Vite の proxy で :8080 へ）
[Spring Boot] backend/src/main/java/com/mobileapp/backend/
   ├─ balance/BalanceController   … URL と入力チェック（ChargeRequest）
   ├─ balance/BalanceService      … 業務ルール（上限・残高不足）、トランザクション
   ├─ balance/AccountRepository   … accounts テーブルの参照・増減（JPA）
   ├─ balance/ChargeRepository    … charges テーブル（チャージの記録）の読み書き
   ├─ balance/Account             … accounts テーブルの Entity
   └─ common/CurrentUser          … ログイン中ユーザーID の取得（セッションから）
   ▼
[PostgreSQL] accounts・charges（db/init/01_schema.sql）
```

### 他の機能との連携

- **送金（植木）**：送金処理の `@Transactional` メソッドの中で次を呼ぶ。
  ```java
  balanceService.withdraw(senderId, amount);  // 残高不足なら 422 の例外 → 全体が取り消し
  balanceService.deposit(receiverId, amount);
  // transfers に INSERT
  ```
  受け取り側には残高上限をかけない（上限はチャージのみ）。
- **ユーザー設定（岩城）**：
  - ログインは実装済み：`common/CurrentUser` がセッションからユーザーIDを返す。各機能のコードは変更不要。
  - 新規登録時に `accounts` にも残高 0 の行を作る処理も実装済み（`user/UserRepository.insertAccount`）。
- **ホーム（加茂）**：`HomePage` に `<BalanceCard />` を置いている。位置やデザインは自由に変えてOK。
- **履歴（小林）**：履歴画面にはチャージを出していない。チャージの記録は `charges` にあり、残高画面に出す。

## 6. テスト

`backend` フォルダで `./mvnw test`（Windows は `mvnw.cmd test`）。DB なしで動く。

| ファイル（`backend/src/test/java/com/mobileapp/backend/balance/`） | 内容 |
| --- | --- |
| `BalanceServiceTest`（8件） | 残高取得、口座なし→404、チャージ成功と記録、上限超え→422（記録しない）、金額0以下・上限超え→400、残高不足の出金→422、入金に上限をかけない |
| `BalanceControllerTest`（5件） | 残高 API のレスポンス形式、ログインなし→401、チャージ成功、チャージ履歴、金額の範囲外・未入力→400 とメッセージ |

手動確認（実 DB）：DB・バックエンド・フロントを起動し、http://localhost:5173 で残高表示 → チャージ → 完了 → ホームに反映を確認。10件同時チャージで上限を超えないことも確認済み。

フロントの自動テストはまだない（`npm run lint` と `npm run build` のみ）。

## 7. 前提・未決事項

- チャージ上限 100,000円 / 残高上限 1,000,000円 は仮の値（`BalanceService` の定数で変更可）。
- ログインの照合（パスワード）と Cookie のセッションは `user/` で実装済み。ログインしていなければ 401 になり、自分の残高しか見られない。
