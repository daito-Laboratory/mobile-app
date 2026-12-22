# 使いすぎ機能 設計メモ

担当：山崎

| 置き場所 | パス |
| --- | --- |
| フロントエンド | `frontend/src/features/budget/` |
| バックエンド | `backend/src/main/java/com/mobileapp/backend/budget/` |
| テスト | `backend/src/test/java/com/mobileapp/backend/budget/` |
| DB | `db/init/01_schema.sql` の `budgets`・`expenses` |

今月いくら使ったかを見せ、自分で決めた上限に近づいたら知らせる。知らせるだけで、送金は止めない。

## 1. 機能要件

| ID | 要件 | 備考 |
| --- | --- | --- |
| G-1 | 今月の使用金額（買い物＋送金＋その他）を表示する | チャージと、受け取った送金は含めない |
| G-2 | 毎月1日に0円から数え直す | 日本時間の月で集計する |
| G-3 | 月の上限を自分で設定・変更できる | 1円以上 1,000,000円以下の整数 |
| G-4 | 上限の80%以上で「注意」、上限以上で「使いすぎ」を出す | 上限ちょうども「使いすぎ」に含める |
| G-5 | 状態に合わせてユーザーアイコンの色を変える | 普段はグレー、注意は黄色、使いすぎは赤 |
| G-6 | 送金確認画面で、その送金をすると80%以上・上限以上になるときに知らせる | 送金はそのままできる |
| G-7 | 上限が未設定なら警告を出さず、設定への案内を出す | |
| G-8 | 買い物・その他の金額を手で記録・削除できる | アプリに買い物の機能がないため。残高は減らさない |

メインの色も赤なので、状態は色だけでなく、アイコンの「!」の印と文字でも表す。

## 2. 非機能要件

| 区分 | 要件 | 実現方法 |
| --- | --- | --- |
| 正確性 | 送金や記録の内容と、合計がずれない | 合計は保存せず、表示のたびに `transfers` と `expenses` から計算する |
| 金額の扱い | 端数・誤差が出ない | 円の整数（`BIGINT` / `long`）。80% の判定も割り算をせず、掛け算で比べる |
| セキュリティ | ほかの人の使用金額や記録を見られない・消せない | API は `currentUser.id()` の分だけを扱う。ほかの人の状態を返す API は作っていない（「6. グループ画面でアイコンを使うとき」） |
| 送金への影響 | この機能が失敗しても送金できる | 送金の処理（`TransferService`）には手を入れない。確認画面は、取得に失敗したらお知らせを出さないだけにする |
| 見分けやすさ | 色が見分けにくくても状態が分かる | 色に加えて、「!」の印と「注意」「使いすぎ」の文字を出す |
| 応答性 | 取引が増えても表示が遅くなりにくい | 集計するのは今月1か月分だけ。`expenses` に（ユーザー、使った日）の索引を付け、`transfers` は既存の索引を使う |
| 保守性 | ほかの担当と作業場所が重ならない | コードは `budget/` と `features/budget/` にまとめ、ほかの担当の画面には部品を置くだけにする |

## 3. 集計の決まり

- 送金：`transfers` の、自分が送った `COMPLETED` の分を自動で合計する（記録し直さない）
- 買い物・その他：`expenses` の合計。記録できるのは今月1日から今日までの日付だけ
- 「今月」「今日」は、サーバーの設定に関係なく日本時間で決める（`BudgetService.ZONE`）
- 合計は、足し込んでいく列や変数を持たず、表示のたびに今月分の記録から数え上げる。月が変わると対象の記録がなくなり、自動で0円に戻る。記録を消したときや送金したときも、合計がずれない

計算は `BudgetService.summarize()` の1か所で行う。

```
spent（今月の使用金額）
  = shopping … expenses の SHOPPING の合計（sumExpenses）
  + transfer … transfers の、自分が送った分の合計（sumSentTransfers）
  + other    … expenses の OTHER の合計（sumExpenses）
```

足し算は `SpendingBreakdown.total()`、上限との比較は `BudgetStatus.of(spent, monthlyLimit)`。

## 4. 画面

| URL | 画面 | ファイル |
| --- | --- | --- |
| `/` | 自分のアイコンと今月の使用金額のカード | `BudgetCard.jsx`（`pages/HomePage.jsx` に配置） |
| `/budget` | 使いすぎチェック（自分のアイコン、合計と内訳、上限の設定、支出の記録と一覧） | `BudgetPage.jsx` |
| `/transfer/confirm` | 注意・使いすぎのお知らせ | `BudgetTransferNotice.jsx`（`TransferConfirmPage.jsx` に配置） |

`/budget` で上限を変えたり、支出を記録・削除したりすると、その場でアイコンの色と文が変わる。

お知らせの取得に失敗しても、送金はできる（お知らせを出さないだけ）。

## 5. API

ユーザーはログイン情報（Cookie のセッション）で識別する。扱えるのは自分のデータだけ。

| メソッド | URL | 内容 |
| --- | --- | --- |
| GET | `/api/budget` | 今月の使用金額と上限 |
| PUT | `/api/budget` | 上限の設定・変更 |
| GET | `/api/budget/preview?amount=3000` | その金額を送金したあとの使用金額と状態（送金はしない） |
| GET | `/api/budget/expenses` | 今月記録した支出（新しい順） |
| POST | `/api/budget/expenses` | 支出の記録（201） |
| DELETE | `/api/budget/expenses/{id}` | 記録の削除（204） |

`GET /api/budget`、`PUT /api/budget`、`preview` の返事は同じ形。

```json
{
  "month": "2026-12",
  "monthlyLimit": 30000,
  "spent": 14000,
  "breakdown": { "shopping": 8000, "transfer": 1500, "other": 4500 },
  "status": "OK"
}
```

- `monthlyLimit`：未設定なら `null`
- `status`：`UNSET`（未設定）、`OK`（80%未満）、`CAUTION`（80%以上）、`WARNING`（上限以上）

```json
PUT /api/budget のリクエスト:           { "monthlyLimit": 30000 }
POST /api/budget/expenses のリクエスト: { "category": "SHOPPING", "amount": 1200, "spentOn": "2026-12-22" }
支出の返事:                             { "id": 1, "category": "SHOPPING", "amount": 1200, "spentOn": "2026-12-22" }
```

`category` は `SHOPPING`（買い物）か `OTHER`（その他）。

| ステータス | 場面 | message の例 |
| --- | --- | --- |
| 400 | 未入力・金額が範囲外 | `上限は1,000,000円までです` |
| 400 | 今月1日から今日まで以外の日付 | `使った日は、今月1日から今日までの日付にしてください` |
| 401 | ログインしていない | `ログインしてください` |
| 404 | 記録がない（ほかの人の記録も同じ） | `記録が見つかりません` |

## 6. グループ画面でアイコンを使うとき

グループ機能は別の担当が作る。メンバーのアイコンの色を変えるために、次の2つを用意してある。

**画面**：状態を渡すと色が変わる部品

```jsx
import BudgetAvatar from '../budget/BudgetAvatar.jsx'

<BudgetAvatar displayName={member.displayName} status={member.budgetStatus} />
```

**バックエンド**：何人かの状態をまとめて取る（グループ機能の Service から呼ぶ）

```java
Map<Long, BudgetStatus> statuses = budgetService.getStatuses(memberIds);  // users.id → 状態
```

- 返すのは状態だけ。金額と上限は、ほかの人に見せない
- **だれの状態を見てよいかは `getStatuses` では確かめない。** 同じグループのメンバーかを呼ぶ側で確かめてから、見てよい人の ID だけを渡す
- ほかの人の状態を取れる API は、まだ作っていない（グループの仕組みがなく、だれでも見られてしまうため）
- 1人ずつ集計するので、1グループ（数十人まで）の表示に使う

## 7. テスト

`backend` フォルダで `./mvnw test`。DB なしで動く。

| ファイル | 内容 |
| --- | --- |
| `BudgetServiceTest` | 合計、80%・100% の境目、日本時間での月の区切り、送金後の試算、日付のチェック、まとめて取得 |
| `BudgetControllerTest` | 返事の形、ログインなし→401、入力エラー→400 とメッセージ |

SQL は `.github/scripts/smoke-test.sh` で、実際の DB につないで確かめる。

## 8. 前提・未決事項

- **DB の変更**：`budgets` と `expenses` を追加した（`db/init/01_schema.sql`）。すでに DB を起動している人は、足りない2つのテーブルだけを追加すれば、データを残したまま使える。データが消えてもよければ `docker compose down -v && docker compose up -d` で作り直してもよい。
- 【チームで記入】ほかのメンバーに自分の状態（使いすぎ）が見えることへの同意をどう取るか（表示のオン・オフなど）。
- 上限と支出1件の最大 1,000,000円は仮の値（`BudgetService.MAX_AMOUNT` と `budgetApi.js` の `MAX_AMOUNT`）。
- 一度設定した上限を未設定に戻す操作はない。
