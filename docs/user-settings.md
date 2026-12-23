# ユーザー設定（新規登録・ログイン・プロフィール）の設計メモ

担当：岩城 / 関連コード：`backend/.../user/`・`backend/.../common/CurrentUser.java`・`frontend/src/pages/{Login,Signup,Settings}Page.jsx`・`frontend/src/api/authApi.js`・`frontend/src/components/RequireAuth.jsx`

## 何を作ったか
- **新規登録**：表示名とパスワードだけを入力する。**ユーザーID（`users.user_code`）はサーバーが自動で発行**し、登録後に画面で知らせる。そのままログイン済みになる。
- **ログイン / ログアウト**：ユーザーIDとパスワードが**合っていなければ入れない**。
- **プロフィール**：確認と、表示名の変更（ユーザーIDは変更できない）。
- **ログインしていない人は、ホーム・送金・履歴・設定などの画面に入れない**（ログイン画面に戻される）。請求リンク（`/pay/<番号>`）だけは新規登録画面に移り、登録・ログインのあとに請求の画面へ戻る（[payment-link.md](payment-link.md)）。

## ログインの仕組み（Cookie のセッション）
1. `POST /api/auth/login` でパスワードを照合する（BCrypt）。合っていれば、サーバーがセッションに `users.id` を入れ、Cookie（`JSESSIONID`）を返す。
2. 以降のリクエストは、ブラウザが Cookie を自動で付ける。`common/CurrentUser.id()` がセッションからユーザーIDを返す。
3. ログインしていなければ `CurrentUser.id()` が 401（`ログインしてください`）を返す。**各機能は `currentUser.id()` を呼ぶだけ**で、ログインの方式を気にしなくてよい。

## API
| メソッド | パス | 内容 | 主なエラー |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | `{displayName, password}` → 登録して `{userCode, displayName}`（201）。ログイン済みになる | 400（表示名が空・50文字超、パスワードが8〜64文字でない） |
| POST | `/api/auth/login` | `{userCode, password}` → `{userCode, displayName}` | 401 `ユーザーIDまたはパスワードが違います` |
| POST | `/api/auth/logout` | セッションを捨てる（204）。ログインしていなくても 204 | - |
| GET | `/api/users/me` | ログイン中のユーザー `{userCode, displayName}` | 401 |
| PUT | `/api/users/me` | `{displayName}` で表示名を変更 | 400 / 401 |

- 返事に `users.id` と `password_hash` は含めない。
- 新規登録のとき、`users` と同じトランザクションで残高0円の口座（`accounts`）も作る（作らないと残高画面が 404 になる）。

## パスワードの入力欄
- はじめは文字を隠し、欄の右に斜線の入った目のボタンを出す。押すと文字が見え、斜線が消える。もう一度押すと隠れる。
- アイコンは今の状態を表す（斜線あり＝隠れている）。
- ログインと新規登録の、すべてのパスワード欄に付く（部品は `components/UserField.jsx`）。

## ユーザーIDの自動発行
- 英小文字と数字の8文字（例：`k9bwjr4y`）。読み間違えやすい `i l o 0 1` は使わない。
- DB の `user_code`（`UNIQUE` と、英小文字・数字・`_` で3〜30文字の `CHECK`）に収まる。
- 重複したら `INSERT ... ON CONFLICT DO NOTHING` で検知して作り直す（10回まで。それでもだめなら 503）。

## セキュリティで気をつけたこと
| 項目 | 対応 |
| --- | --- |
| パスワードの保存 | BCrypt のハッシュだけを保存する。平文は保存しない |
| IDの有無を推測されない | 「IDが無い」と「パスワードが違う」は同じメッセージ・同じ 401。IDが無いときもダミーのハッシュで照合して、応答時間の差も出さない |
| セッションの使い回し | ログイン・新規登録のたびに古いセッションを捨てて作り直す。ログアウトでセッションを無効にする |
| Cookie | `HttpOnly`（JavaScript から読めない）、`SameSite=Lax`（別サイトからの POST には付かない）。有効期間は8時間 |
| CSRF | API は JSON（`Content-Type: application/json`）しか受け付けない。別サイトのフォームからは送れず、Cookie も `SameSite=Lax` で付かない |
| パスワードの長さ | 8〜64文字。BCrypt は先頭72バイトまでしか扱えないため、全角が多くて72バイトを超える場合は 400 にする |
| 他人の情報 | 履歴 API はログイン中の本人の分だけを返す（`?userCode=` で他人の履歴は取れない） |

## 他の機能への影響
- **`X-User-Id` ヘッダーは廃止**した。ログインしていなければ 401 になる。
- **履歴 API**（`GET /api/transfers`）：`userCode` パラメータをやめ、ログイン中の本人の履歴を返す形にした。
- **テスト**：「ログイン済み」の作り方は `.sessionAttr(CurrentUser.SESSION_KEY, 1L)`。
- **ホーム**：ホーム API（`GET /api/home`、`docs/home.md`）がログイン中のユーザー名と「よく取引する相手」を返す。
- **他の機能から利用者を探す**：`UserService` の `getUser(id)` / `getUserByCode(userCode)` を使う（`UserRepository` を直接使わない）。返すのは `UserProfile`（パスワードのハッシュは含まない）。いなければ 404。送金とホームが使っている。
- **curl で試す**：ログインして Cookie を保存する（`docs/balance.md` に例がある）。

## テスト
| テスト | 内容 |
| --- | --- |
| `AuthServiceTest`（12件） | ハッシュ化して保存・IDが重複したら作り直す・ログインの照合（違うパスワード・存在しないID・大文字小文字・長すぎるパスワード）・入力チェック |
| `AuthControllerTest`（11件） | ログイン成功でセッションに入る・失敗は 401 でセッションを作らない・ログアウト・未ログインは 401・表示名の変更 |
| `UserCodeGeneratorTest`（3件） | 発行するIDの形式（DB の形式チェックに収まる）・毎回違う |

## まだやっていないこと
- ログインを何度も失敗したときのロック（総当たりの対策）
- パスワードの変更・再設定、退会
- 本番向けの対策（Spring Security の導入、CSRF トークン、HTTPS 前提の `Secure` Cookie など）
