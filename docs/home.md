# ホーム機能 設計メモ

担当：加茂

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/pages/HomePage.jsx`、`frontend/src/pages/home/`（部品）、`frontend/src/api/homeApi.js` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/home/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/home/` |

## 1. 画面

| 部品 | ファイル | 内容 |
| --- | --- | --- |
| ホーム画面 | `pages/HomePage.jsx` | データを取ってきて、下の部品を並べる |
| ヘッダー | `pages/home/HomeHeader.jsx` | 「〇〇 さん」と、お知らせのベル・設定の歯車（設定は下のタブには置かない） |
| 残高 | `features/balance/BalanceCard.jsx` | 残高機能（山崎）の部品をそのまま使う |
| かんたん送金 | `pages/home/QuickSend.jsx` | 金額と相手を選んで送金確認画面へ |
| 金額選択 | `pages/home/AmountSelect.jsx` | コンボボックスで定額候補から選ぶか、1〜100,000円の整数を入力する。残高不足は「送金する」を押したときに知らせる |
| 相手選択 | `pages/home/PartnerSelect.jsx` | よく取引する相手からプルダウンで選ぶ（アイコン・表示名・ユーザーIDを出す。`components/UserLabel.jsx`） |

下部タブ（ホーム・送金・請求・履歴）は、ホームと、送金・請求・履歴とその中の画面（`/transfer/...`、`/payment/...`、`/history`）に出す。ホームから開く画面（残高、チャージ、お知らせ、設定）では出さず、見出しの左にホームに戻る「‹」を置く（`docs/architecture.md` の「画面の共通ルール」）。請求リンクの画面（`/pay/番号`）は、決まるまでタブを出さない。判定は `components/Layout.jsx` にまとめてある。

かんたん送金は `/transfer/confirm` に `{ receiverUserCode, receiverDisplayName, amount }` を渡す（`docs/transfer.md`）。

## 2. API

### GET /api/home — ホーム画面の内容

```json
200 OK
{
  "user": { "userCode": "alice", "displayName": "Alice" },
  "frequentPartners": [
    { "userCode": "bob", "displayName": "Bob", "transferCount": 3 }
  ]
}
```

- `frequentPartners`：「よくやり取りする相手」は送金と受取が合計2回以上の人。請求・リンク請求の支払いを含め、`COMPLETED` の送金を1件につき1回数える。未払いの請求は含めない。回数が多い順、同じ回数なら最近取引した順に最大5人
- 残高は残高機能の `GET /api/balance` を使うので、ここには入れない
- 内部の `users.id` は返さない

| ステータス | 場面 | message |
| --- | --- | --- |
| 401 | ログインしていない（セッションがない） | `ログインしてください` |
| 404 | ユーザーがいない | `ユーザーが見つかりません` |

## 3. アーキテクチャ

```
HomeController   … URL
HomeService      … 自分の情報（user/UserService）と、よく取引する相手をまとめる
HomeRepository   … transfers と users を相手ごとに数える（SQL）
```
