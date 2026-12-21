# mobile-app

個人間で手軽に送金できるモバイルアプリ。

## 解決したい課題

- 既存の送金アプリは機能が多く、使い方が複雑
- PayPay など同じサービスの利用者同士でないと送金のやり取りができない

## コンセプト

- UI をシンプルにする
- 機能は「1回の送金」を基本とする

## 主な機能

- ユーザー設定（ID など）
- 送金
- 残高
- 履歴
- データベース（作成）

## 技術スタック

- フロントエンド: React (`frontend/`)
- バックエンド: Java / Spring Boot（ビルド: Maven）(`backend/`)
- データベース: PostgreSQL

## ディレクトリ構成（予定）

```
mobile-app/
├── frontend/   # React
└── backend/    # Java (Spring Boot)
```

## 開発環境のセットアップ

### 必要なもの

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [VS Code](https://code.visualstudio.com/)
- JDK 21 / Node.js（LTS）※アプリ実装開始時に使用

### 起動手順

```bash
# 1. 環境変数ファイルを作成（初回のみ。パスワードは各自変更）
cp .env.example .env

# 2. DB（PostgreSQL）と pgAdmin を起動
docker compose up -d

# 停止
docker compose down
```

| サービス | 接続先 | 備考 |
| --- | --- | --- |
| PostgreSQL | `localhost:5432` | DB名・ユーザー・パスワードは `.env` の値 |
| pgAdmin | http://localhost:5050 | `.env` の `PGADMIN_EMAIL` / `PGADMIN_PASSWORD` でログイン |

- pgAdmin から DB に接続するときのホスト名は `db`
- DB を初期化したいときは `docker compose down -v`（データが消えます）

### VS Code

リポジトリを開くと推奨拡張機能（Java / Spring Boot / React / Docker 向け）のインストールを案内されるので「インストール」を選んでください。
