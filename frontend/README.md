# frontend

React + Vite のフロントエンド。

```bash
npm install     # 初回・package.json が変わったとき
npm run dev     # http://localhost:5173 で起動
npm run lint    # 静的チェック
npm run build   # 本番ビルド（dist/）
npm run test:e2e # 画面の自動テスト（e2e/。使い方はルートの README）
```

`/api` で始まるリクエストは `vite.config.js` の proxy によりバックエンド（`http://localhost:8080`）に転送されます。

## ディレクトリ

```
src/
├── main.jsx         # エントリーポイント
├── App.jsx          # 画面と URL の対応表（ルーティング）
├── index.css        # 共通スタイル
├── api/client.js    # バックエンド API 呼び出し（api.get / api.post など）
├── utils/format.js  # 金額表示（formatYen）
├── components/      # 複数画面で使う部品（Layout = 下部タブ）
├── pages/           # 1画面 = 1ファイル
├── features/balance/ # 残高機能（担当: 山崎）残高カード・残高画面・チャージ画面・API・CSS
└── features/transfer/ # 送金機能（担当: 植木）送金・確認・完了画面・API・CSS
```

| URL | ファイル |
| --- | --- |
| `/login` | `pages/LoginPage.jsx` |
| `/signup` | `pages/SignupPage.jsx` |
| `/` | `pages/HomePage.jsx` |
| `/balance` | `features/balance/BalancePage.jsx` |
| `/charge` | `features/balance/ChargePage.jsx` |
| `/transfer` | `features/transfer/TransferPage.jsx` |
| `/transfer/confirm` | `features/transfer/TransferConfirmPage.jsx` |
| `/transfer/complete` | `features/transfer/TransferCompletePage.jsx` |
| `/history` | `pages/HistoryPage.jsx` |
| `/settings` | `pages/SettingsPage.jsx` |
