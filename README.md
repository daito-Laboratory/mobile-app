# mobile-app

個人間で手軽に送金できるモバイルアプリ。

**進捗確認**：[PR 一覧](https://github.com/daito-Laboratory/mobile-app/pulls)（誰が何を出し、レビュー・マージがどこまで進んだか）

## チームの反省（12/23）

1. 表記揺れの修正・共通化（先に行う）
2. デザイン細部の作りこみ
   - 戻り画面などを統一する
3. スプリントレビューの問題点を修正
   - IDを打ち込まないといけない
   - 簡単送金が必要な場面はどこか
   - 制限の部分を考える
   - 利用場面を考える

### 担当ごとの問題点

**【岩城】ユーザー設定（新規登録・ID）**

- 新規登録の下文章をのける
- ユーザーIDの例がわかりにくい
- ID重複時の処理
- IDの重複

**【植木】送金**

- 送金画面の値段設定（1円ごと機能いらない）
- 送金相手（IDいらない、名前だけでいいのでは）
- 残高不足の表記タイミング
- かんたん送金の相手をプルダウンに

**【小林】請求・履歴**

- 請求画面（金額範囲表記＋無駄な文章消す）
- 請求画面：個人と一人当たりを分けて請求する
- 履歴（"ホームに戻る"ボタンいるのか）

**【山崎】使いすぎ**

- 使いすぎ画面（冗長な文章が多い＋無駄な機能）
- 上限設定後→更新されたという情報が欲しい（完了画面が小さく出てくる）

**【加茂】ホーム**

- 下ボタン（ボトムナビ）をいつ表示する[メイン画面を基準に]
  - 方針→メイン画面時（下のバーを表示）、それ以外（表示しない）
  - キャンセル機能

**【全体】担当を決める必要あり**

- 文字の赤をどうするのか
- 表記のAIっぽさ
- ロード中画面
- "？"アイコンなどを実装する

**[場面設定]**

日常的にやり取りする相手（コンビニ）と一緒に買い物をする場面で：よく取引する人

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

### ユーザーストーリー

- **ターゲット**：学生
- **場面**：飲み会のあとの割り勘

| 困りごと | 解決策 | 担当 |
| --- | --- | --- |
| 相手がアプリを持っていないと、新規登録してもらうのが面倒 | **請求リンク**を送る。受け取った人の新規登録はシンプルにする | 加茂（請求リンク） |
| 機能が多すぎると使いづらい | 機能をしぼって**シンプル**にする | 全員 |
| つい使いすぎてしまう | 使える金額に**制限**をかける | 山崎（使いすぎ） |
| 割り勘のお金を集める | **請求機能**：自動で請求し、払っていない人に**リマインド**する | 小林（請求）・岩城（リマインド） |

## 機能

| 機能 | 内容 |
| --- | --- |
| ユーザー設定 | 新規登録（表示名・パスワード。ユーザーIDは自動で発行）、ログイン / ログアウト、プロフィール確認・編集 |
| 残高 | 残高表示（ホーム画面）、チャージ（仮想残高を追加） |
| 使いすぎ | 今月の使用金額（買い物＋送金＋その他）を表示。自分で決めた上限に近づくと、アイコンの色と文字で知らせる |
| 送金 | 相手のユーザーIDと金額を入力 → 確認 → 完了 |
| 履歴 | 送った・受け取った取引の一覧（相手・金額・日時） |
| お知らせ | 送金を受け取るとお知らせ。ホームのベルに未読の件数、押すと一覧 |
| 請求リンク | 請求画面でリンク（`/pay/番号`）を作って送る。開いた人は（アカウントがなければ登録してから）そのまま払える。何人でも1人1回 |

送金時のチェック：残高不足 / 存在しないID / 自分宛て / 二重送金

### 担当

| 担当 | 新しい担当 | 機能 |
| --- | --- | --- |
| 加茂 | 請求リンク | ホーム |
| 岩城 | リマインド | ユーザー設定 |
| 山崎 | 使いすぎ | 残高 |
| 植木 | DB | 送金、お知らせ |
| 小林 | 請求 | 履歴 |

各担当のコードの置き場所（担当が決まったものから追記）

| 機能 | 担当 | フロントエンド | バックエンド | 仕様 |
| --- | --- | --- | --- | --- |
| 残高 | 山崎 | `frontend/src/features/balance/` | `backend/src/main/java/com/mobileapp/backend/balance/` | `docs/balance.md` |
| 使いすぎ | 山崎 | `frontend/src/features/budget/` | `backend/src/main/java/com/mobileapp/backend/budget/` | `docs/budget.md` |
| 送金 | 植木 | `frontend/src/features/transfer/` | `backend/src/main/java/com/mobileapp/backend/transfer/` | `docs/transfer.md` |
| お知らせ | 植木 | `frontend/src/features/notification/` | `backend/src/main/java/com/mobileapp/backend/notification/` | `docs/notification.md` |
| 履歴 | 小林 | `frontend/src/pages/HistoryPage.jsx`、`pages/history/` | `backend/src/main/java/com/mobileapp/backend/transfer/`（TransferHistory〜） | `docs/transfer.md` |
| ユーザー設定 | 岩城 | `frontend/src/pages/`（Login・Signup・Settings） | `backend/src/main/java/com/mobileapp/backend/user/` | `docs/user-settings.md` |
| ホーム | 加茂 | `frontend/src/pages/HomePage.jsx`、`pages/home/` | `backend/src/main/java/com/mobileapp/backend/home/` | `docs/home.md` |
| 請求リンク | 加茂 | `frontend/src/features/payment-link/` | `backend/src/main/java/com/mobileapp/backend/paymentlink/` | `docs/payment-link.md` |

## 画面

全8画面：ログイン / 新規登録 / ホーム（残高） / 送金 / 送金確認 / 送金完了 / 履歴 / 設定

ほかに、残高・チャージ・お知らせ一覧（ホームのベルから開く）の画面がある。

## データベース

| テーブル | 主な項目 |
| --- | --- |
| ユーザー | ユーザーID（自動で発行）、表示名、パスワード（ハッシュ化して保存）、登録日時・更新日時 |
| 残高 | ユーザーID、金額 |
| 取引 | 送り手、受け手、金額、日時 |
| お知らせ | 受け取る人、もとになった送金、既読にした日時 |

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
├── e2e/                 # 画面の E2E テスト（Playwright。ログイン・送金などを通しで試す）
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

### 共通の DB につなぐ（クラウド）

ふだんは各自の PC の DB を使う。メンバー同士で実際にやり取り（新規登録した人に別の人の PC から送金する など）を試すときは、全員で同じクラウドの DB（Neon）につなぐ。画面とバックエンドは各自の PC で動かし、DB だけを共通にする。

1. 接続情報（ホスト・パスワードなど）を DB の担当者から個別に受け取る（チャットなど。リポジトリや PR には書かない）
2. `.env.neon.example` を `.env.neon` にコピーし、受け取った値に書き換える

   ```bash
   cp .env.neon.example .env.neon      # Windows は copy .env.neon.example .env.neon
   ```

3. いつもどおりバックエンドを起動する（`./mvnw spring-boot:run`、Windows は `mvnw.cmd spring-boot:run`）。`.env.neon` があれば、自動でクラウドの DB につながる
4. 手元の DB に戻すときは、`.env.neon` の名前を変えるか消して、バックエンドを起動し直す

- 共通の DB はみんなのデータが入っている。`docker compose down -v` のようには作り直さない
- テーブルの変更は、マイグレーション（`db/migrations/`）が `main` に入ると自動で共通の DB に反映される（`.github/workflows/migrate.yml`。結果は「Actions」タブの「共通 DB へのマイグレーション」）。接続情報は、リポジトリの Settings → Secrets and variables → Actions の `NEON_DATABASE_URL`（Neon の connection string）に登録しておく（登録できるのはリポジトリの管理者）
- 試すときは各自が新規登録した自分のユーザーを使うと、ほかの人の確認とぶつかりにくい
- しばらく使わないと DB が休止し、次の最初の1回だけ1秒ほど遅くなる
- 画面の E2E テスト（Playwright）を手元で動かすときは、先に `.env.neon` の名前を変える。置いたままだと共通の DB でテストが動き、テスト用のユーザーや送金が入る（起動確認スクリプト `smoke-test.sh` は手元の DB を指定して動くので影響しない）

### 開発環境（Render）

PC で起動しなくても、ブラウザ（スマホも可）からアプリを触れる場所。チームの合言葉を知っている人だけが開ける。DB は上の共通の DB（Neon）なので、データはみんなで共有。

- **アドレスと合言葉**はチームの Slack で共有する（公開リポジトリには書かない）。開くとブラウザが ID とパスワードを聞くので合言葉を入れ、そのあとはいつものログイン画面（alice など）
- **更新**：`main` に入って CI が ✓ になると、自動で作り直される（`.github/workflows/deploy.yml`。テーブルの変更があるときは、共通の DB へのマイグレーションが終わってから）。作り直しには5〜10分かかる。手で作り直すときは「Actions」タブの「開発環境へのデプロイ」→「Run workflow」
- **しばらく使わないと止まる**（無料プラン）。次に開くときは起動に1分ほどかかる。発表の前には一度開いておく

| しくみ | 中身 |
| --- | --- |
| 箱（Docker イメージ） | `Dockerfile`。画面（React）をビルドして Spring Boot に入れ、1つのサーバーで画面と API を返す |
| 画面の URL | `/login`、`/pay/1` などを直接開いても画面を返す（`common/SpaFallbackConfig`） |
| 合言葉 | 環境変数 `DEV_ACCESS_USER`・`DEV_ACCESS_PASSWORD` を設定したときだけ Basic 認証をかける（`common/DevAccessFilter`）。各自の PC・CI では設定しないので今までどおり。`/api/health`（Render の起動確認）だけは合言葉なし |
| Render の環境変数 | `.env.neon` と同じ5つ ＋ `DB_SSLMODE=require`、合言葉の2つ、`SERVER_SERVLET_SESSION_COOKIE_SECURE=true`（ログインの Cookie を HTTPS のときだけ送る） |
| 自動で作り直す合図 | Render の Settings → Deploy Hook の URL を、リポジトリの Secrets の `RENDER_DEPLOY_HOOK_URL` に登録する（登録できるのはリポジトリの管理者）。登録していなければ作り直さない |

手元で同じ箱を試すとき（手元の DB につなぐ。http://localhost:18080 で開く）：

```bash
docker build -t mobile-app .
docker run --rm -p 18080:8080 -e DB_HOST=host.docker.internal -e POSTGRES_PORT=5432 -e DB_SSLMODE=disable mobile-app
```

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
| DB・バックエンドの起動確認 | 空の DB に `db/init/*.sql` を流し、バックエンドを起動して、ログイン・新規登録・残高・履歴・お知らせを呼ぶ | `docker compose down -v && docker compose up -d` のあと `set -a; . ./.env; set +a; bash .github/scripts/smoke-test.sh` |
| マイグレーションの確認 | `db/migrations/` を流した結果が `db/init/01_schema.sql` と同じか。`main` にあるマイグレーションを書き換えていないか | `BASE_REF=origin/main bash .github/scripts/check-migrations.sh`（Docker だけで動く） |

- ✗ になったら、PR 画面の「Details」から失敗した行を見て直し、同じブランチに push する（自動でやり直される）。
- 「マイグレーションの確認」が落ちたら、`01_schema.sql` とマイグレーションの片方だけを直していないか確認する（手順は `.agents/skills/change-db/SKILL.md`）。
- `main` に入ると、別のワークフロー「共通 DB へのマイグレーション」（`.github/workflows/migrate.yml`）が、まだ流していないマイグレーションを共通の DB に流す。`main` の CI が ✓ になると、「開発環境へのデプロイ」（`.github/workflows/deploy.yml`）が開発環境を作り直す。
- 「DB・バックエンドの起動確認」が落ちたら、`db/init/` の SQL とバックエンドのコードがずれていないか確認する（例：新しい列を `NOT NULL` で足したのに、デモデータに入れていない）。

### 画面の E2E テスト（Playwright）

ログインして送金するまでの流れなどを、**実際のブラウザで通しで試す**自動テスト（`e2e/`）。PR を出すと GitHub Actions（`.github/workflows/e2e.yml`）が動かす。

**見た目が変わった画面だけを、変更前と変更後の2枚を並べて、PR のコメントに自動で貼る。** 同じテストを「変更前（`main`）」と「変更後（この PR）」で動かして画面を撮り、1ピクセルでも違う画面だけを貼る。

| 変更前（main） | 変更後（この PR） |
| --- | --- |
| 今の `main` の画面 | この PR の画面 |

- コードのどこが変わったかは、PR の「Files changed」で見る（画像の差分は作らない）。
- 変わらなかった画面は貼らない（「変更のなかった N 件」と件数だけ書く）。変更前になかった画面は「新しい画面」として貼る。
- **画面を変える PR では、コメントを見て、意図した変更だけが出ているか確認する。** 意図していない画面が出ていたら、崩れている可能性がある。
- テストが失敗したときは、失敗した画面も貼る。コメントは PR に1つだけで、push するたびに更新される。

| 試していること | テスト |
| --- | --- |
| ログイン → ホーム → 送金（入力・確認・完了）→ 残高が減る → 履歴に出る | `ログインして送金する` |
| 存在しないID・残高不足の送金はできない | `送金先のユーザーIDが存在しないと…` / `残高が足りないと…` |
| ログインの成功・失敗、ログインしていないと入れない | `デモユーザー alice でログインできる` ほか |
| 新規登録でIDが自動で発行され、そのIDでログインできる | `新規登録するとユーザーIDが…` |

**手元で動かす**（API と画面は自動で起動する。DB だけ先に起動しておく）：

```bash
docker compose down -v && docker compose up -d          # 空の DB（テーブルとデモデータは自動で入る）
cd e2e
npm install && npx playwright install chromium          # 初回だけ
npx playwright test                                     # 実行。撮った画面は e2e/screenshots/ に保存される
npx playwright test --headed                            # ブラウザの動きを見ながら実行
```

- テストは毎回、新しいユーザーを API で作ってから動かす。何度実行しても同じ結果になり、デモユーザーの残高も変わらない。
- 画面の文言（ボタンの名前など）を変えると、テストが失敗することがある。意図した変更なら、`e2e/tests/` の文言を合わせる。
- 画面を撮りたいところは、テストに `await shot(page, '17-xxx', '説明')` を足す（番号の順に PR に並ぶ）。
- **毎回変わる値（日時・ランダムなID）は、灰色で隠して撮る**（`shot` の `mask`）。隠さないと、変更がなくても「変更あり」になってしまう。日時やIDが出る画面を撮るときは、`e2e/tests/login-transfer.spec.js` の例のように隠す。
- 変更前と変更後の比べ方は `e2e/scripts/compare-screenshots.js`、コメントの作り方は `.github/scripts/post_e2e_screenshots.py`。
- PR のコメントの画像は、専用ブランチ `e2e-screenshots` に保存している（変わった画面の画像だけ。消してもアプリには影響しない）。フォークからの PR には貼られない。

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

## チームの反省（12/21）

- レビュアーに設定（あいている人が見る）
- アカウントを作成する
- 担当を分けて作っていく
- 送金に方向性を持っていくのかどうか
- どこにこだわっていくのか
- GitHub Actions などを実行し、開発の流れを理解する
