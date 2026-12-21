# mobile-app

個人間で手軽に送金できるモバイルアプリ。

## 作業ログ

### 各メンバーの作業場所

ブランチや PR を push すると、この表は自動で更新されます。すぐ反映したいときは [更新ボタン](https://github.com/daito-Laboratory/mobile-app/actions/workflows/update-workplaces.yml) を開き「Run workflow」を押してください。メンバーと GitHub ユーザー名の対応は [`.github/members.json`](.github/members.json) で変更できます。

<!-- WORKPLACES:START -->
| 担当 | 名前 | ブランチ | PR |
| --- | --- | --- | --- |
| ホーム | 加茂 | [feature/home-screen](https://github.com/daito-Laboratory/mobile-app/tree/feature/home-screen) | [#5](https://github.com/daito-Laboratory/mobile-app/pull/5) |
| ユーザー設定 | 岩城 | [feature/user-settings](https://github.com/daito-Laboratory/mobile-app/tree/feature/user-settings) | [#4](https://github.com/daito-Laboratory/mobile-app/pull/4) |
| 残高 | 山崎 | [claude/project-thread-91b4ch](https://github.com/daito-Laboratory/mobile-app/tree/claude/project-thread-91b4ch) | [#3](https://github.com/daito-Laboratory/mobile-app/pull/3) |
| 送金 | 植木 | [feature/transfer](https://github.com/daito-Laboratory/mobile-app/tree/feature/transfer) | [#6](https://github.com/daito-Laboratory/mobile-app/pull/6) |
| 履歴 | 小林 | [feature/transaction-history](https://github.com/daito-Laboratory/mobile-app/tree/feature/transaction-history) | [#7](https://github.com/daito-Laboratory/mobile-app/pull/7) |
<!-- WORKPLACES:END -->

[PR 一覧](https://github.com/daito-Laboratory/mobile-app/pulls) / [ブランチ一覧](https://github.com/daito-Laboratory/mobile-app/branches)

### 作業メモ

作業が終わったら1行追記してください（GitHub 上で README を開き、右上の鉛筆ボタンから編集できます）。新しいものを上に書きます。

| 日付 | 名前 | やったこと | PR |
| --- | --- | --- | --- |
| 12/21 | 植木 | フロントエンド・バックエンドのひな形を追加 | #2 |
| 12/21 | 植木 | DB のテーブル定義とデモデータを追加 | #1 |
| 12/21 | やま | README・開発環境（Docker / VS Code）・担当表を作成 | - |

## 目次

1. [作業ログ](#作業ログ)
2. [概要](#概要)
3. [機能・担当](#機能)
4. [画面](#画面)
5. [データベース](#データベース)
6. [技術スタック・構成](#技術スタック構成)
7. [開発環境のセットアップ](#開発環境のセットアップ)
8. [開発の進め方](#開発の進め方)

## 概要

### 解決したい課題

- 既存の送金アプリは機能が多く、使い方が複雑
- PayPay など同じサービスの利用者同士でないと送金のやり取りができない

### コンセプト

- UI はシンプルに
- 「1回の送金」を基本とする

## 機能

| 機能 | 内容 |
| --- | --- |
| ユーザー設定 | 新規登録（ユーザーID・表示名・パスワード）、ログイン / ログアウト、プロフィール確認・編集 |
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

## 画面

全8画面：ログイン / 新規登録 / ホーム（残高） / 送金 / 送金確認 / 送金完了 / 履歴 / 設定

## データベース

| テーブル | 主な項目 |
| --- | --- |
| ユーザー | ユーザーID、表示名、パスワード（ハッシュ化して保存） |
| 残高 | ユーザーID、金額 |
| 取引 | 送り手、受け手、金額、日時 |

## 技術スタック・構成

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
│       ├── user/        #   ユーザー設定（作成予定）
│       ├── account/     #   残高（作成予定）
│       └── transfer/    #   送金・履歴（作成予定）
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

1. GitHub で Pull Request（PR）を作成
2. 1人以上がレビューして承認
3. `main` にマージし、ブランチを削除

| ブランチ名（英小文字・ハイフン区切り） | 用途 |
| --- | --- |
| `feature/xxx` | 機能追加 |
| `fix/xxx` | バグ修正 |
| `docs/xxx` | ドキュメント |

### 注意

- `.env` やパスワードなどの秘密情報はコミットしない
- コミットは小さく、メッセージは何をしたか一言で
