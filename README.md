# mobile-app

個人間で手軽に送金できるモバイルアプリ。

**進捗確認**：[PR 一覧](https://github.com/daito-Laboratory/mobile-app/pulls)（誰が何を出し、レビュー・マージがどこまで進んだか）

## チームの反省（12/21）

- レビュアーに設定（あいている人が見る）
- アカウントを作成する
- 担当を分けて作っていく
- 送金に方向性を持っていくのかどうか
- どこにこだわっていくのか
- GitHub Actions などを実行し、開発の流れを理解する

## 目次

1. [概要](#概要)
2. [機能・担当](#機能)
3. [画面](#画面)
4. [データベース](#データベース)
5. [技術スタック・構成](#技術スタック構成)
6. [開発環境のセットアップ](#開発環境のセットアップ)
7. [開発の進め方](#開発の進め方)

## 概要

## メモ
- ホーム画面
  - ボトムナビの機能を決めたい
  - デザインの統一(色、ボタンの形等)
      
- 送金；下にユーザのホバーが出てくるようにする

- お知らせ機能の追加
  - 〇〇に送金されたなど





### 解決したい課題

- 既存の送金アプリは機能が多く、使い方が複雑
- PayPay など同じサービスの利用者同士でないと送金のやり取りができない

### コンセプト

- UI はシンプルに
- 「1回の送金」を基本とする

## 機能

| 機能 | 内容 |
| --- | --- |
| ユーザー設定 | 新規登録（表示名・パスワード。ユーザーIDは自動で発行）、ログイン / ログアウト、プロフィール確認・編集 |
| 残高 | 残高表示（ホーム画面）、チャージ（仮想残高を追加） |
| 送金 | 相手のユーザーIDと金額を入力 → 確認 → 完了 |
| 履歴 | 送った・受け取った取引の一覧（相手・金額・日時） |

送金時のチェック：残高不足 / 存在しないID / 自分宛て / 二重送金

### 担当

| 担当 | 機能 |
| --- | --- |
| 加茂 | ホーム |
| 岩城 | ユーザー設定 |
| 山崎 | 残高 |
| 植木 | 送金 |
| 小林 | 履歴 |

各担当のコードの置き場所（担当が決まったものから追記）

| 機能 | 担当 | フロントエンド | バックエンド | 仕様 |
| --- | --- | --- | --- | --- |
| 残高 | 山崎 | `frontend/src/features/balance/` | `backend/src/main/java/com/mobileapp/backend/balance/` | `docs/balance.md` |
| 送金 | 植木 | `frontend/src/features/transfer/` | `backend/src/main/java/com/mobileapp/backend/transfer/` | `docs/transfer.md` |
| 履歴 | 小林 | `frontend/src/pages/HistoryPage.jsx`、`pages/history/` | `backend/src/main/java/com/mobileapp/backend/transfer/`（TransferHistory〜） | `docs/transfer.md` |
| ユーザー設定 | 岩城 | `frontend/src/pages/`（Login・Signup・Settings） | `backend/src/main/java/com/mobileapp/backend/user/` | `docs/user-settings.md` |
| ホーム | 加茂 | `frontend/src/pages/HomePage.jsx`、`pages/home/` | `backend/src/main/java/com/mobileapp/backend/home/` | `docs/home.md` |

## 画面

全8画面：ログイン / 新規登録 / ホーム（残高） / 送金 / 送金確認 / 送金完了 / 履歴 / 設定

## データベース

| テーブル | 主な項目 |
| --- | --- |
| ユーザー | ユーザーID（自動で発行）、表示名、パスワード（ハッシュ化して保存）、登録日時・更新日時 |
| 残高 | ユーザーID、金額 |
| 取引 | 送り手、受け手、金額、日時 |

## 技術スタック・構成

全体の構成と理由は [docs/architecture.md](docs/architecture.md)、AI ツール向けの決まりは [AGENTS.md](AGENTS.md) を参照。

| 区分 | 技術 |
| --- | --- |
| フロントエンド | React |
| バックエンド | Java / Spring Boot（ビルド: Maven） |
| データベース | PostgreSQL（Docker で起動） |

```
mobile-app/
├── frontend/            # React + Vite（詳細は frontend/README.md）
│   └── src/pages/       #   1画面 = 1ファイル
├── backend/             # Spring Boot 4 / Java 21
│   └── src/main/java/com/mobileapp/backend/
│       ├── common/      #   共通処理（動作確認用 /api/health など）
│       ├── user/        #   ユーザー設定
│       ├── balance/     #   残高
│       ├── transfer/    #   送金・履歴
│       └── home/        #   ホーム
├── db/init/             # テーブル定義・デモデータ（DB 初回起動時に自動実行）
├── .vscode/             # VS Code 推奨拡張・共通設定
├── docker-compose.yml   # PostgreSQL / pgAdmin
├── .env.example         # 環境変数のひな形（.env にコピーして使う）
└── .editorconfig        # インデント・改行コードの統一
```

## 開発環境のセットアップ

### 必要なもの

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [VS Code](https://code.visualstudio.com/)
- JDK 21 / Node.js（LTS）※アプリ実装開始時に使用

### 手順

```bash
git clone https://github.com/daito-laboratory/mobile-app.git
cd mobile-app

cp .env.example .env     # 初回のみ。パスワードは各自変更
docker compose up -d     # DB と pgAdmin を起動
docker compose down      # 停止
```

| サービス | 接続先 | 備考 |
| --- | --- | --- |
| PostgreSQL | `localhost:5432` | DB名・ユーザー・パスワードは `.env` の値 |
| pgAdmin | http://localhost:5050 | `.env` の `PGADMIN_EMAIL` / `PGADMIN_PASSWORD` でログイン |

- pgAdmin から DB に接続するときのホスト名は `db`
- 初回起動時（DB が空のとき）に `db/init/` の SQL が自動で実行され、テーブルとデモ用データが作られる
- デモユーザー（alice / bob / carol）のパスワードは3人とも `password123`。アプリを開くとログイン画面が出るので、これでログインする（新規登録もできる。設計は `docs/user-settings.md`）
- DB を初期化したいときは `docker compose down -v`（データが消えます）
- VS Code でリポジトリを開くと推奨拡張機能の案内が出るので「インストール」を選ぶ

### アプリの起動

ターミナルを2つ開き、DB を起動した状態で実行します。

```bash
# バックエンド（http://localhost:8080）※JDK 21 が必要。Maven のインストールは不要
cd backend
./mvnw spring-boot:run        # Windows は mvnw.cmd spring-boot:run
./mvnw test                   # テスト

# フロントエンド（http://localhost:5173）
cd frontend
npm install                   # 初回・package.json が変わったとき
npm run dev
```

ブラウザで http://localhost:5173 を開き、ホーム画面に「API: OK（DB: ok）」と出ればつながっています。
スマホ表示で確認するときは、Chrome のデベロッパーツールでデバイスツールバーを ON にします。

- フロントの `/api/...` へのリクエストは、Vite がバックエンドに転送する（CORS 設定は不要）
- バックエンドはリポジトリ直下の `.env` を読み込むので、DB の接続情報を別に設定する必要はない
- テーブルは `db/init/*.sql` で作る。JPA の Entity とテーブルが合わないとバックエンドの起動時にエラーになる（`ddl-auto: validate`）

## 開発の進め方

- 期間 4日・5人、アジャイル形式で進める
- `main` は常に動く状態を保つ。作業はブランチを切って行う

### ブランチ → PR → マージ

```bash
git switch main && git pull                  # 最新を取得
git switch -c feature/transfer-screen               # ブランチ作成
# 作業してコミット
git add . && git commit -m "送金画面を追加"
git push -u origin feature/transfer-screen
```

1. GitHub で Pull Request（PR）を作成（作ると自動チェックが動く。下記）
2. 1人以上がレビューして承認
3. 自動チェックがすべて ✓ になっているのを確認して、`main` にマージし、ブランチを削除

| ブランチ名（英小文字・ハイフン区切り） | 用途 |
| --- | --- |
| `feature/xxx` | 機能追加 |
| `fix/xxx` | バグ修正 |
| `docs/xxx` | ドキュメント |

### 自動チェック（CI）

PR を出したときと `main` に入ったときに、GitHub Actions（`.github/workflows/ci.yml`）が次のチェックを自動で行う。結果は PR 画面の「Checks」に出る。**✗ のものがあるうちは `main` にマージしない。**

| チェック | 内容 | 手元で同じことをするには |
| --- | --- | --- |
| バックエンド（テスト） | Java 21 で全テストを実行 | `cd backend && ./mvnw test` |
| フロントエンド（lint・ビルド） | `npm run lint` と `npm run build` | `cd frontend && npm ci && npm run lint && npm run build` |
| DB・バックエンドの起動確認 | 空の DB に `db/init/*.sql` を流し、バックエンドを起動して、ログイン・新規登録・残高・履歴を呼ぶ | `docker compose down -v && docker compose up -d` のあと `set -a; . ./.env; set +a; bash .github/scripts/smoke-test.sh` |

- ✗ になったら、PR 画面の「Details」から失敗した行を見て直し、同じブランチに push する（自動でやり直される）。
- 「DB・バックエンドの起動確認」が落ちたら、`db/init/` の SQL とバックエンドのコードがずれていないか確認する（例：新しい列を `NOT NULL` で足したのに、デモデータに入れていない）。

### 画面の自動テスト（スクショ付き）

ブラウザを自動で操作して画面遷移を確かめ、画面ごとにスクショを残す（Playwright）。今あるのは見本1本（ログイン → ホーム）で、各担当が自分の画面を足していく。

**GitHub で実行**：[Actions の「画面テスト」](https://github.com/daito-Laboratory/mobile-app/actions/workflows/screen-test.yml) → Run workflow → ブランチを選んで実行。終わったら、その実行のページの下の Artifacts から `screenshots` をダウンロードする。`frontend/e2e/` を変えた PR では自動でも動く。

**手元で実行**：DB を起動しておく（`docker compose up -d`）。バックエンドと画面は、動いていなければ自動で起動する。

```bash
cd frontend
npm install && npx playwright install chromium   # 初回のみ
npm run test:e2e                                 # 実行
npm run test:e2e:report                          # 結果とスクショをブラウザで見る
```

スクショは `frontend/test-results/screenshots/` に入る（実行のたびに作り直し。コミットしない）。

**自分の画面を足す**：`frontend/e2e/login.spec.js` をコピーして `e2e/<機能>.spec.js` を作る。ログインが必要な画面は、最初に `login(page)` を呼ぶ。

```js
import { expect, test } from '@playwright/test'
import { login, snap } from './helpers.js'

test('履歴が見られる', async ({ page }) => {
  await login(page) // デモユーザー alice でログイン
  await page.getByRole('link', { name: '履歴', exact: true }).click() // 操作する
  await expect(page.getByRole('listitem').first()).toBeVisible() // 出るはずのものを待つ
  await snap(page, 'history-01', '履歴') // スクショを残す（ファイル名、説明）
})
```

残高のように実行のたびに変わる値は、決め打ちしない。

### AI ツールを使うとき

決まりは `AGENTS.md`、手順書は `.agents/skills/` に1つだけ置き、どのツールでも同じものを使う。

| ツール | 使い方 |
| --- | --- |
| Claude Code | リポジトリのフォルダで開けば自動で読む（`CLAUDE.md` と `.claude/skills/` は、上のファイルへの案内だけ） |
| Codex（ChatGPT のコード用ツール） | リポジトリのフォルダで開けば自動で読む |
| 通常のチャット（ChatGPT、Claude など） | 自動では読まないので、最初に `AGENTS.md` と `docs/architecture.md` を添付する。API や DB を変えるときは、該当する `SKILL.md` も添付する |

- 決まりを変えるときは `AGENTS.md` を、手順を変えるときは `.agents/skills/` を編集する
- 手順書の `name` か `description` を変えたら、`.claude/skills/` の同じ項目もそろえる
- `.env` やパスワードは AI に渡さない

### 注意

- `.env` やパスワードなどの秘密情報はコミットしない
- コミットは小さく、メッセージは何をしたか一言で
