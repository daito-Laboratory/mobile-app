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
