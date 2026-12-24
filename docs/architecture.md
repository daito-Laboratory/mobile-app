# アーキテクチャ

アプリ全体の構成と、その理由をまとめる。人とAI（Claude、ChatGPT など）の両方が読む前提で書く。

- 機能ごとの詳しい仕様は [balance.md](balance.md)・[transfer.md](transfer.md)・[user-settings.md](user-settings.md)・[home.md](home.md)・[notification.md](notification.md)
- 起動方法、担当、ブランチの使い方は [README](../README.md)
- 関数ごとの説明や進捗は書かない
- **【チームで記入】** は、まだ決まっていないか、理由を確認できていないところ。決まったら書き換える

## 1. 全体構成

```mermaid
flowchart LR
  B["ブラウザ<br>React（:5173）"] -->|"/api/..."| V["Vite の proxy<br>（開発時のみ）"]
  V --> S["Spring Boot<br>（:8080）"]
  S --> D[("PostgreSQL<br>（:5432）")]
```

- 画面（frontend）と API（backend）は別々に動き、JSON でやり取りする。
- 開発時は Vite が `/api` へのリクエストを Spring Boot に転送する。
- Docker で動かすのは PostgreSQL と pgAdmin だけ。画面と API は各自の PC で直接起動する。

開発環境（Render）では、画面をビルドして Spring Boot に入れた1つの箱（`Dockerfile`）で動かす。Vite は使わず、Spring Boot が画面と API の両方を返す。

```mermaid
flowchart LR
  B["ブラウザ"] -->|"https（合言葉）"| S["Render<br>Spring Boot（画面 + API）"]
  S --> D[("共通の DB<br>Neon")]
```

## 2. 使っている技術と理由

| 区分 | 技術 | 選んだ理由 |
| --- | --- | --- |
| 画面 | React 19 / Vite / React Router | 【チームで記入】 |
| API | Java 21 / Spring Boot 4 / Maven | 【チームで記入】 |
| DB | PostgreSQL 16 | 【チームで記入】 |
| DB アクセス | Spring Data JPA、一部は SQL（`JdbcTemplate`） | 【チームで記入】使い分けの基準も |
| ログイン | Cookie のセッション。パスワードは BCrypt でハッシュ化 | 【チームで記入】 |
| DB の起動 | Docker Compose | 【チームで記入】 |
| 自動チェック | GitHub Actions（PR と main で、テスト・lint・ビルド・DB の起動確認・マイグレーションの確認。`.github/workflows/ci.yml`。main に入ったマイグレーションは共通の DB に自動で反映。`.github/workflows/migrate.yml`） | 【チームで記入】 |
| 開発環境 | Render（無料プラン、シンガポール）。`main` の CI が ✓ になると自動で作り直す（`.github/workflows/deploy.yml`）。合言葉（Basic 認証）を知っている開発者だけが開ける | 【チームで記入】 |
| 画面の E2E テスト | Playwright（ログイン・送金などを実際のブラウザで通しで試す。変更前（main）と変更後で見た目が変わった画面だけを PR に貼る。`e2e/`、`.github/workflows/e2e.yml`） | 【チームで記入】 |

## 3. フォルダと役割

### バックエンド（`backend/src/main/java/com/mobileapp/backend/`）

機能ごとにフォルダを分け、その中を3つの役割に分ける。

| 役割 | すること | 例 |
| --- | --- | --- |
| Controller | URL と入力チェック | `BalanceController` |
| Service | 業務ルールとトランザクション | `BalanceService` |
| Repository | テーブルの読み書き | `AccountRepository` |

| フォルダ | 内容 |
| --- | --- |
| `balance/` | 残高の表示とチャージ。残高を変える処理はすべてここに置く |
| `budget/` | 使いすぎ（今月の使用金額と上限）。`transfers` は読み取りだけ。画面は今はなく、API だけを残してある。仕様は [budget.md](budget.md) |
| `transfer/` | 送金と履歴。残高は直接変えず、`balance/` の `BalanceService` を呼ぶ |
| `user/` | 新規登録、ログイン、プロフィール。登録時に残高0円の口座も作る。ほかの機能が利用者を探すときは `UserService` を呼ぶ |
| `notification/` | お知らせ（送金の受け取り、請求が届いた、グループに追加された）。`TransferService`、`PaymentService`、`GroupService` から作られる |
| `split/` | 割り勘（グループの中で支払いを記録し、精算を計算する）。計算は `SplitCalculator`。確定すると `payment/` の `PaymentService` で請求を作る。仕様は [split.md](split.md) |
| `home/` | ホーム画面に出す情報（自分の名前、よく取引する相手）。残高は `balance/` の API を使う |
| `common/` | 全機能で使うもの（ログイン中のユーザー、入力エラーの返し方、動作確認用 API） |

ほかの機能のデータを変えるときは、その機能の Service を呼ぶ。ホーム・履歴・お知らせは、集計や結合のために `transfers` と `users` を SQL で直接読んでいる（読み取りだけ）。

### フロントエンド（`frontend/src/`）

| フォルダ | 内容 |
| --- | --- |
| `App.jsx` | URL と画面の対応表 |
| `api/` | API を呼ぶ共通の関数（`client.js`）と、ログイン・ホーム・履歴の API 呼び出し |
| `features/<機能>/` | 機能ごとの画面・API 呼び出し・CSS（残高、送金、お知らせ） |
| `pages/` | そのほかの画面（ホーム、履歴、ログイン、新規登録、設定）。ホームと履歴の部品は `pages/home/`、`pages/history/` |
| `components/`、`utils/` | 複数の画面で使う部品と関数 |

## 4. データ

テーブルは `db/init/01_schema.sql`、デモデータは `db/init/02_seed.sql` で作る。

```mermaid
erDiagram
  users ||--o{ user_groups : "管理する"
  users ||--o{ group_members : "参加する"
  user_groups ||--|{ group_members : "所属する"
  user_groups ||--o{ splits : "割り勘"
  splits ||--o{ split_expenses : "支払い"
  split_expenses ||--|{ split_expense_members : "割る人"
  split_expenses ||--o| split_games : "勝負"
  split_games ||--|{ split_game_players : "出た人"
  splits ||--o{ split_payment_requests : "確定して請求"
  payment_requests ||--o| split_payment_requests : "割り勘の請求"
  users ||--|| accounts : "1人に1口座"
  users ||--o{ charges : "チャージの記録"
  users ||--o| budgets : "上限を設定"
  users ||--o{ expenses : "支出を記録"
  users ||--o{ transfers : "送る・受け取る"
  users ||--o{ notifications : "受け取る"
  transfers ||--o| notifications : "受け取りのお知らせ"
  payment_requests ||--o| notifications : "請求のお知らせ"
  user_groups ||--o{ notifications : "追加のお知らせ"
  users ||--o{ payment_links : "リンクで請求"
  users ||--o{ password_reset_tokens : "パスワードの再設定"
  payment_links ||--o{ payment_link_payments : "1人1回払う"
  transfers ||--o| payment_link_payments : "払ったときの送金"
```

| テーブル | 内容 |
| --- | --- |
| `users` | 利用者。`id` は内部用、`user_code` は送金相手に伝える公開 ID。`phone_number` はログインと相手探しに使う電話番号（本人以外には返さない）。`avatar_*` は設定画面で決めるアイコン（絵文字と色か写真。`docs/user-settings.md`） |
| `accounts` | 残高 |
| `charges` | チャージの記録（金額・日時・チャージ後の残高） |
| `password_reset_tokens` | パスワードの再設定のリンクの合言葉（SHA-256 だけを保存）。30分で切れて、1回しか使えない（`docs/user-settings.md`） |
| `user_groups` | グループ名と管理者 |
| `group_members` | 所属、参加順と招待権限 |
| `splits` | 割り勘（グループの中に名前を付けて作る） |
| `split_expenses` | 割り勘の支払い。立て替えた人、金額、用途 |
| `split_expense_members` | 支払いを割る人 |
| `split_games` | 支払いの勝負（おごる人を決める）。1つの支払いに1回だけ |
| `split_game_players` | 勝負に出た人と順位 |
| `split_payment_requests` | 割り勘を確定したときに送った請求 |
| `budgets` | 使いすぎの月の上限。設定した人だけ行がある |
| `expenses` | 手で記録した支出（買い物・その他）。今は使っていない（記録済みのデータを残してある） |
| `transfers` | 送金の記録。履歴画面にも使う。memo は送った人が書いた内容（任意） |
| `notifications` | お知らせ（送金を受け取った人、請求された人、グループに追加された人宛て）。`read_at` が NULL なら未読 |
| `payment_requests` | 1対1の請求。transfer_id が空なら承認待ち、記録済みなら支払い済み。created_at は請求した日時（V12 より前の請求は空） |
| `payment_links` | 請求リンク。番号（URL の `/pay/<id>`）、請求した人、1人あたりの金額 |
| `payment_link_payments` | 請求リンクをだれが払ったか。同じ人は1つのリンクを1回だけ払える |

ふだんは各自の PC の DB（Docker）を使う。メンバー同士のやり取りを試すときは、共通のクラウド DB（Neon）に `.env.neon` でつなぐ（手順は README の「共通の DB につなぐ」）。

共通の DB は作り直せないので、テーブルの変更は差分（マイグレーション。`db/migrations/V<番号>__<内容>.sql`）にして、`main` に入ったときに Flyway で流す。どこまで流したかは共通の DB の `flyway_schema_history` に記録される。`db/init/01_schema.sql`（各自の DB 用の完成形）とマイグレーションを流した結果が同じかは CI で確かめる。

JPA はテーブルを作らない。Entity とテーブルが合わないと、バックエンドは起動時にエラーになる（`ddl-auto: validate`）。

## 5. 重要な決定と共通ルール

| 決まり | 理由 |
| --- | --- |
| 金額は円の整数（`long` / `BIGINT`）で扱う | 小数の誤差を出さないため |
| 残高は「読んでから書く」のではなく、条件付きの UPDATE 1回で変える | 同時に操作されても残高がずれないようにするため |
| 残高の増減は `BalanceService` を通す | 残高不足などのチェックを1か所にまとめるため |
| 送金の出金・入金・記録・お知らせは1つのトランザクションで行う | 「引いたのに足されない」を防ぐため |
| 送金には確認画面ごとの `requestId` を付け、同じ値は1回しか処理しない | 二重送金を防ぐため（詳細は [transfer.md](transfer.md)） |
| 操作している本人は `currentUser.id()` で取り、URL や入力では受け取らない | 他人の残高や履歴を操作・表示できないようにするため。ログインの方式が変わっても各機能を直さずに済む |
| エラーは `message` に日本語で入れる | 画面がそのまま表示できるようにするため |

ログインしていない人は、API では 401、画面ではログイン画面に戻される（`components/RequireAuth.jsx`）。仕組みは [user-settings.md](user-settings.md) を参照。

### 画面の共通ルール

画面は、下のフッター（ホーム・送金・請求・履歴）にある機能かどうかで2つに分ける。

| 種類 | 画面の例 | フッター | ホームに戻る「‹」 |
| --- | --- | --- | --- |
| フッターにある機能 | 送金、請求、履歴（その中の画面も含む。送金の確認・完了、請求の個人・グループなど） | 出す | 置かない（フッターでホームに戻れる） |
| フッターにない機能（ホームから入る） | 残高、チャージ、設定、お知らせ | 出さない | 見出しの左に置く |

- 戻るボタンは、文字の「← ホームに戻る」ではなく、見出しの左の「‹」にそろえる（見出しと矢印の共通部品を使う。形は [design.md](design.md)）
- 新しい画面を作るときは、どちらの種類かを決めてから作る
- 機能の中で一つ前の画面に戻る「‹」（請求の個人・グループから請求方法の選択に戻る、など）は、どちらの種類でも置いてよい。ルールの対象は「ホームに戻る」だけ
- 機能の説明の文は、基本的に画面に書かない。使う人が知っておく必要があることだけ、「？」のヘルプマークを置き、押したときに見せる。ヘルプマークは画面ごとに作らず、共通部品 `components/HelpMark.jsx` を使う。見出しやラベルのすぐ右に置き、説明は短い文で4つまで（使い方は [design.md](design.md) の「「？」のヘルプマーク」。見本は請求リンク `CreatePaymentLinkPage.jsx`）
- 説明ではないものは、そのまま画面に出す：エラー、読み込み中、「まだ記録はありません」などの状態、入力のルール（「1円〜100,000円」「8文字以上」）、取り消せないことなどの注意
- 読み込み中は、画面全体を待たせず、すぐ出せるものを先に出して、データが必要な場所だけグレーの枠にする（シームレス）。何を出すかが届くまで決まらない画面だけ「くるくる」にする。どちらも共通部品 `components/Loading.jsx` を使う（使い分けは [design.md](design.md) の「読み込み中の表示」）

## 6. まだ決まっていないこと

| 項目 | 決まったこと |
| --- | --- |
| 公開先（どこで動かすか） | 開発環境として Render（合言葉付き。README の「開発環境（Render）」）。だれでも使える形で公開するかは【チームで記入】 |
| 公開する場合のログインの安全対策（[user-settings.md](user-settings.md) の「まだやっていないこと」） | 【チームで記入】 |
| 画面のファイルの置き場所（`features/` と `pages/` のどちらにそろえるか） | 【チームで記入】 |
| チャージの上限 10万円、残高の上限 100万円、送金の上限 10万円（いずれも仮の値） | 【チームで記入】 |
| チャージも履歴に残すか | 【チームで記入】 |
| フロントエンドの自動テストを書くか（画面の E2E テストは追加済み。画面の部品ごとのテストを書くか） | 【チームで記入】 |
| 画面の共通ルールの例外：送金・請求の完了画面に「ホームへ戻る」ボタンを残すか | 【チームで記入】 |
| 画面の共通ルールの例外：請求リンクを開いた画面（`/pay/番号`。ホームからではなく外から開く）のフッターと戻るボタン | 【チームで記入】 |
