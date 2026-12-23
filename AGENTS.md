# AGENTS.md

AI ツール（Claude Code、Codex など）が作業の前に読む、共通の決まり。

個人間で送金できるアプリ。画面は React、API は Spring Boot、DB は PostgreSQL。残高は仮想で、実際のお金は動かない。

## 先に読むもの

- 全体の構成と決まり：`docs/architecture.md`
- 機能の仕様：`docs/balance.md`、`docs/transfer.md`、`docs/user-settings.md`、`docs/home.md`、`docs/notification.md`、`docs/budget.md`、`docs/payment-request.md`、`docs/payment-link.md`、`docs/split.md`（その機能を触るとき）
- 担当と画面の一覧：`README.md`
- 作業の手順書：API の追加・変更は `.agents/skills/add-api/SKILL.md`、DB の変更は `.agents/skills/change-db/SKILL.md`

## コマンド

```bash
cp .env.example .env && docker compose up -d   # DB を起動（.env のコピーは初回のみ）
cd backend && ./mvnw spring-boot:run           # API（:8080）
cd backend && ./mvnw test                      # バックエンドのテスト（DB なしで動く）
cd frontend && npm install && npm run dev      # 画面（:5173）
cd frontend && npm run lint && npm run build   # 画面のチェック（部品ごとの自動テストはない）
cd e2e && npm install && npx playwright install chromium && npx playwright test   # 画面の E2E テスト（DB を起動しておく。API と画面は自動で起動する）
```

Windows では `./mvnw` の代わりに `mvnw.cmd` を使う。

## コードの決まり

- バックエンドは機能ごとにフォルダを分け、Controller / Service / Repository に分ける。
- 操作している本人の ID は `currentUser.id()` で取り、URL や入力では受け取らない。セッションも各機能で直接読まない。
- 金額は円の整数（`long` / `BIGINT`）。小数は使わない。
- 残高の増減は `BalanceService` を使う。`accounts` を直接更新しない。
- ほかの機能から利用者を探すときは `UserService` を使う。`UserRepository` を直接使わない。
- API の返事に `users.id` や `password_hash` を入れない。相手は `userCode` と `displayName` で表す。電話番号（`phone_number`）は本人にだけ返す。
- エラーは `ResponseStatusException` で返し、画面に出せる日本語のメッセージを付ける。
- 画面から API を呼ぶときは `frontend/src/api/client.js` の `api` を使う。金額の表示は `formatYen`。
- 画面の文言、コメント、テスト名は日本語で書く。
- フッター（ホーム・送金・請求・履歴）にない機能の画面は、フッターを出さず、見出しの左にホームに戻る「‹」を置く。フッターにある機能の画面には、ホームに戻る「‹」を置かない。機能の中で一つ前の画面に戻る「‹」は置いてよい（`docs/architecture.md` の「画面の共通ルール」）。
- 機能の説明の文は画面に書かない。必要なものだけ「？」のヘルプマーク（共通部品 `components/HelpMark.jsx`。使い方は `docs/design.md`）を押したときに見せる。エラー、状態、入力のルール、取り消せないことなどの注意は、説明ではないのでそのまま出す。

## 作業の決まり

- `main` に直接 push しない。ブランチ（`feature/`、`fix/`、`docs/`）を切って PR を出す。
- 変えた側のチェックを通してから PR を出す（バックエンドは `./mvnw test`、画面は `npm run lint` と `npm run build`）。
- PR を出すと自動チェック（CI）と画面の E2E テストが動く。✗ のものがあるうちは `main` にマージしない（見方と手元での実行方法は `README.md` の「自動チェック（CI）」「画面の E2E テスト」）。
- 画面の文言やボタンの名前を変えたら、`e2e/tests/` のテストも合わせる。
- 仕様を変えたら、同じ PR で `docs/` も直す。
- 公開リポジトリなので、`.env`、`.env.neon` などの `.env.*`、パスワード、個人情報をコミットしない。開発環境（Render）のアドレスと合言葉もリポジトリに書かない。
- `.env.neon`（共通のクラウド DB）につないでいるときは、DB を作り直したり SQL を流したりする前に利用者へ確認する。みんなのデータが消える。
- テーブルを変えるときは、`db/init/01_schema.sql` と `db/migrations/` の差分ファイルの両方を直す。`main` に入ったマイグレーションは書き換えない（手順は `change-db`）。
- 決まっていないこと（`docs/architecture.md` の【チームで記入】）は推測で決めず、確認する。
