# 送金機能 設計メモ

担当：植木

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/transfer/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/transfer/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/transfer/` |
| DB | `db/init/01_schema.sql` の `transfers`（`request_id`、`memo` 列を追加） |

送金先を「検索」「取引した相手」「請求一覧」から選び、確認してから送金する。残高の増減は残高機能（`docs/balance.md`）の `BalanceService` を使う。

## 1. 機能要件

| ID | 要件 | 備考 |
| --- | --- | --- |
| T-1 | 送金先を「検索（ユーザーIDか電話番号）」「取引した相手」「請求一覧」から選んで送金できる | 下記「画面の流れ」 |
| T-1a | 請求一覧で請求を選ぶと、金額は請求の金額に決まり、そのまま確認画面へ進む | 払うと請求は支払い済みになる（`POST /api/payment-requests/{id}/pay`） |
| T-1b | 検索・取引した相手で選んだときは、金額を入れてから確認画面へ進む | 金額の画面の「‹」で送金先の選択に戻れる |
| T-2 | 確認画面で相手の表示名と金額を確認してから送金する（ユーザーIDは出さない） | 「戻って修正する」で入力値を保ったまま戻れる |
| T-3 | 存在しないユーザーID・電話番号には送金できない | 検索の結果に出ないので選べない（「見つかりません」と出す） |
| T-4 | 自分自身には送金できない | 同上 |
| T-5 | 残高を超える金額は送金できない | 画面でもチェックし、サーバーでも最終チェック |
| T-6 | 1回の送金は 1円以上 100,000円以下の整数 | 画面とサーバーの両方でチェック |
| T-7 | 二重送金しない（ボタン連打・通信の再送・ブラウザの「戻る」） | 下記「二重送金の防ぎ方」 |
| T-8 | 完了画面で相手・金額・日時・送金後の残高を表示する | 共通の完了の表示（`components/Complete.jsx`）を使う |
| T-9 | 金額を入れるときに、内容（何のお金か）を30文字まで書ける。任意 | 書かれていれば、確認画面、相手の[お知らせ](notification.md)、2人の履歴に出す。書かれていなければ何も出さない。請求・請求リンクの支払いと、ホームのかんたん送金には入力欄がない（かんたん送金は、確認画面の「戻って修正する」で書ける） |

## 2. 非機能要件

| 区分 | 要件 | 実現方法 |
| --- | --- | --- |
| 一貫性 | 「引いたのに足されない」「お金が増える・消える」が起きない | 出金・入金・記録・受け取った人へのお知らせを1つのトランザクションで実行。どこかで失敗すれば全部取り消し |
| 同時実行 | 同時に送金しても残高がマイナスにならない | 残高の増減は条件付き UPDATE 1回（`BalanceService`）。残高ぎりぎりの同時送金で、超えた分だけ 422 になることを確認済み |
| デッドロック回避 | AさんとBさんが同時にお互いへ送金しても止まらない | 口座は常に `users.id` の小さい順に更新する |
| 二重送金防止 | 同じ送金が2回実行されない | 確認画面ごとに発行する `requestId` を `transfers.request_id`（UNIQUE）に保存 |
| 金額の扱い | 端数・誤差が出ない | 円の整数（`BIGINT` / `long`） |
| セキュリティ | 内部の `users.id` を画面に出さない | API は `userCode`・`displayName` だけを返す |

### 二重送金の防ぎ方

1. 確認画面を開いたときに、フロントで `requestId`（UUID）を1つ作る。
2. 「送金する」を押すと、`requestId` と一緒に送金 API を呼ぶ。送信中はボタンを無効化する。
3. サーバーは `requestId` がすでに `transfers` にあれば、**送金せずに1回目の結果を返す**。
4. 同じ `requestId` が同時に届いた場合は、`request_id` の UNIQUE 制約で後のほうが取り消され、1回目の結果を返す。
5. 完了画面へは `replace` で移動するので、ブラウザの「戻る」で確認画面に戻って再送することもできない。

10件同時に同じ `requestId` を送り、送金が1回だけ行われることを確認済み。

## 3. 画面

| URL | 画面 | ファイル |
| --- | --- | --- |
| `/transfer` | 送金（送金先を選ぶ → 金額を入れる。現在の残高も表示。「請求一覧」に[届いた請求](payment-request.md)を出す） | `frontend/src/features/transfer/TransferPage.jsx` |
| `/transfer/confirm` | 送金確認 | `frontend/src/features/transfer/TransferConfirmPage.jsx` |
| `/transfer/complete` | 送金完了 | `frontend/src/features/transfer/TransferCompletePage.jsx` |

### 画面の流れ

```
送金（/transfer）。画面を上・真ん中・下の3つに分ける
├─ 上：検索（ユーザーIDか電話番号を入れると、下に結果が出る）── 選ぶ ──→ 金額を入力 ──→ 送金確認
├─ 真ん中：取引した相手（枠の中でスクロール）──────── 選ぶ ──→ 金額を入力 ──→ 送金確認
└─ 下：「請求一覧」ボタン（届いた請求の件数つき）
     └─ 届いた請求の一覧（名前と金額）────────────── 選ぶ ──→ 送金確認（金額は請求の金額のまま）
```

- 送金先を選ぶ画面は、画面の高さに収める。取引した相手が増えても、画面全体ではなく真ん中の枠の中だけがスクロールし、上の検索と下のボタンはいつも見える
- 取引した相手は、送金・受け取りをしたことがある相手（`GET /api/transfers/partners`、最近取引した順に最大50人）
- 検索の結果・取引した相手・請求一覧は、アイコン・表示名・ユーザーIDを出す（`components/UserLabel.jsx`）。選んだあとの金額の入力と確認画面は、アイコンと表示名だけ
- 「請求一覧」を押すと、同じ URL のまま届いた請求の一覧に切り替わる。1件の行は、請求の「送った請求」と同じ部品（`features/payment/PaymentRequestRow.jsx`）で、相手・金額・請求した日時を出し、割り勘で届いた請求なら相手の名前の横にイベント名のラベルを出す（履歴と同じ形。未払いの請求しか出ないので、状態は出さない）。新しい順（日時の記録がない古い請求はいちばん下）。見出しの左の「‹」で送金先の選択に戻る。お知らせの請求を押して来たときは、はじめから請求の一覧を開き、その請求を目立たせる
- 検索ボタンはない。入力を止めて 0.25 秒たつと探し、入力欄の下に結果（表示名とユーザーID）を出す。結果が多いときは、結果の所だけスクロールする
  - ユーザーID：入力した文字で始まる人を最大10人（`GET /api/transfers/recipients`。自分は出ない）
  - 電話番号：0から始まる10〜11桁がそろったときだけ、その番号の人を1人（`GET /api/transfers/recipient`）。途中までの数字では探さない（他人の電話番号を探れないようにするため）。自分の番号なら `自分には送金できません` と出す
  - 見つからなければ「見つかりません」
- 金額を入れる画面は同じ URL（`/transfer`）の中の2段目。見出しの左の「‹」で送金先の選択に戻る（機能の中で一つ前に戻る「‹」。`docs/architecture.md` の「画面の共通ルール」）
- 請求に払うときは、送金 API ではなく請求の API（`POST /api/payment-requests/{id}/pay`）で払う。請求が支払い済みになり、通常の送金と同じく履歴に残る。確認画面の「戻る」は届いた請求の一覧に戻る

画面間のデータは React Router の `state` で渡す。確認・完了画面を URL で直接開いた場合は、それぞれ送金画面・ホームに戻す。

送金確認画面へは次の2か所から入れる（どちらの形でも受け付ける）。

| 入口 | 渡すデータ |
| --- | --- |
| 送金画面（`/transfer`） | `{ recipient: { userCode, displayName }, amount, memo }`。`memo` は内容（書いていなければ空）。届いた請求を選んだときは `paymentRequestId`（請求の id）も付く |
| ホームのかんたん送金（`pages/HomePage.jsx`） | `{ receiverUserCode, receiverDisplayName, amount }` |

ホームから来た場合も、相手の存在・自分宛て・残高不足は送金 API が最終チェックする。
API 呼び出しは `frontend/src/features/transfer/transferApi.js`、スタイルは同フォルダの `transfer.css`、金額表示は `frontend/src/utils/format.js` の `formatYen`。

## 4. API

ユーザーはログイン情報（Cookie のセッション）で識別する（残高機能と同じ `common/CurrentUser`）。

### GET /api/transfers/recipient?userCode=bob — 送金相手の確認

`userCode` には、ユーザーIDか電話番号（ハイフンがあってもよい）を入れる。返事に電話番号は含めない。

```json
200 OK
{ "userCode": "bob", "displayName": "Bob" }
```

### GET /api/transfers/partners — 取引したことがある相手（送金画面の「取引した相手」）

送金・受け取り（`COMPLETED`）をしたことがある相手を、最近取引した順に最大50人返す。電話番号は返さない。

```json
200 OK
[
  { "userCode": "bob", "displayName": "Bob" }
]
```

### GET /api/transfers/recipients?prefix=b — ユーザーIDの先頭一致検索（送金画面と「IDで請求」の検索）

ユーザーIDの入力中に、先頭が一致する送金相手を最大10件、新しい入力に合わせて表示する。ログイン中の本人は候補から除外する。接頭辞は英小文字・数字・`_`のみ（大文字は小文字に変換）で、1文字以上30文字以内。

```json
200 OK
[
  { "userCode": "bob", "displayName": "Bob" }
]
```

### POST /api/transfers — 送金

```json
リクエスト: { "receiverUserCode": "bob", "amount": 3000, "requestId": "6f1c2b9e-...（UUID）", "memo": "昨日のランチ代" }
200 OK:
{
  "id": 1,
  "receiver": { "userCode": "bob", "displayName": "Bob" },
  "amount": 3000,
  "balance": 7000,
  "createdAt": "2026-12-21T15:00:00+09:00"
}
```

`memo` は任意（30文字まで。省くか空白だけならメモなし）。`balance` は送金後の自分の残高。同じ `requestId` で再送した場合も、200 で1回目と同じ内容を返す。

### GET /api/transfers — 履歴（担当：小林）

ログイン中ユーザーが送った・受け取った送金を、新しい順に返す。

```json
200 OK
[
  { "id": 4, "direction": "SENT", "partnerName": "Carol", "partnerUserCode": "carol", "amount": 300, "createdAt": "2026-12-22T10:55:00+09:00", "eventName": "京都旅行", "memo": null },
  { "id": 2, "direction": "RECEIVED", "partnerName": "Bob", "partnerUserCode": "bob", "amount": 2500, "createdAt": "2026-12-22T09:54:00+09:00", "eventName": null, "memo": "昨日のランチ代" }
]
```

`direction` は `SENT`（送った）か `RECEIVED`（受け取った）。`partnerUserCode` は相手のユーザーIDで、相手のアイコンを出すのに使う。`eventName` は、グループの割り勘の請求を払った送金ならそのイベント名で、画面では相手の横に出す（ほかの送金は null。割り勘が消えると null になる）。`memo` は送った人が書いた内容（書かれていなければ null）。まだ払われていない請求は、お金が動いていないので返さない。利用者はログイン情報（`currentUser.id()`）で決める（以前の `?userCode=alice` は廃止）。

### エラー

| ステータス | 場面 | message |
| --- | --- | --- |
| 400 | 入力なし・金額が範囲外 | `送金先のユーザーIDを入力してください` / `1回の送金は100,000円までです` など |
| 400 | 内容が30文字を超える | `内容は30文字以内で入力してください` |
| 400 | 自分宛て | `自分には送金できません` |
| 401 | ログインしていない（セッションがない） | `ログインしてください` |
| 404 | 相手がいない | `ユーザーIDまたは電話番号が見つかりません` |
| 409 | 他人の `requestId` を使った | `この送金リクエストは使用できません` |
| 422 | 残高不足 | `残高が不足しています` |

## 5. アーキテクチャ

```
[React] frontend/src/features/transfer/（TransferPage → TransferConfirmPage → TransferCompletePage）
   │  features/transfer/transferApi.js → api/client.js（ログインの Cookie は自動で付く）
   ▼  /api/transfers...
[Spring Boot] backend/src/main/java/com/mobileapp/backend/transfer/
   ├─ TransferController   … URL と入力チェック（TransferRequest）、同時再送時の結果返却
   ├─ TransferService      … 業務ルール（相手・自分宛て・上限・二重送金）、トランザクション
   │     ├─ balance/BalanceService.withdraw / deposit（残高機能）
   │     ├─ user/UserService.getUserByCode / getUser（相手を探す。ユーザー機能）
   │     └─ notification/NotificationService.notifyTransferReceived（受け取った人へお知らせ）
   ├─ TransferRepository   … transfers テーブル（JPA）
   ├─ Transfer             … transfers テーブルの Entity
   ├─ TransferHistoryController … 履歴 API の URL
   ├─ TransferHistoryService    … 履歴の業務ロジック
   └─ TransferHistoryRepository … 履歴の読み取り（transfers と users をつなぐ SQL）
   ▼
[PostgreSQL] transfers / accounts / users / notifications
```

### 他の機能との連携

- **履歴（小林）**：送金1回につき `transfers` に1行入る（`status` は常に `COMPLETED`。失敗した送金は取り消されるので行は残らない）。履歴 API は「4. API」の `GET /api/transfers` を参照。
- **ユーザー設定（岩城）**：相手を探すのは `user/UserService`（`docs/user-settings.md`）。
- **残高（山崎）**：`BalanceService.withdraw` / `deposit` / `getAccount` を使っている。
- **お知らせ（植木）**：送金が成功すると、同じトランザクションで受け取った人宛てのお知らせを1件作る（同じ `requestId` の再送では作らない）。詳細は `docs/notification.md`。
- **ホーム（加茂）**：かんたん送金は `/transfer/confirm` に `{ receiverUserCode, receiverDisplayName, amount }` を渡せば、そのまま送金確認画面になる。

## 6. 前提・未決事項

- **DB の変更**：`transfers` に `request_id UUID NOT NULL UNIQUE` を追加した。既に DB を起動している人は `docker compose down -v && docker compose up -d` で作り直す（データは消える）。
- 1回の送金上限 100,000円は仮の値（`TransferService.MAX_TRANSFER_AMOUNT` と `features/transfer/transferApi.js` の `MAX_TRANSFER_AMOUNT`）。
- 受け取り側には残高上限をかけていない（`docs/balance.md` と同じ方針）。
- 内容のメモ（`transfers.memo`）は V14 で追加した。それより前の送金は NULL。
