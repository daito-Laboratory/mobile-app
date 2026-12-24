# ユーザー設定（新規登録・ログイン・プロフィール）の設計メモ

担当：岩城 / 関連コード：`backend/.../user/`・`backend/.../common/CurrentUser.java`・`frontend/src/pages/{Login,Signup,Settings}Page.jsx`・`frontend/src/api/authApi.js`・`frontend/src/components/RequireAuth.jsx`

## 何を作ったか
- **新規登録**：表示名・電話番号・パスワードを入力する（電話番号は必須）。**ユーザーID（`users.user_code`）はサーバーが自動で発行**し、登録後に画面で知らせる。そのままログイン済みになる。
- **ログイン / ログアウト**：ユーザーIDか電話番号と、パスワードが**合っていなければ入れない**。
- **プロフィール**：確認と、表示名・電話番号・アイコンの変更（ユーザーIDは変更できない）。電話番号ができる前に登録した人は「未登録」と出て、ここから登録する。
- **ログインしていない人は、ホーム・送金・履歴・設定などの画面に入れない**（ログイン画面に戻される）。請求リンク（`/pay/<番号>`）だけは新規登録画面に移り、登録・ログインのあとに請求の画面へ戻る（[payment-link.md](payment-link.md)）。

## ログインの仕組み（Cookie のセッション）
1. `POST /api/auth/login` でパスワードを照合する（BCrypt）。合っていれば、サーバーがセッションに `users.id` を入れ、Cookie（`JSESSIONID`）を返す。
2. 以降のリクエストは、ブラウザが Cookie を自動で付ける。`common/CurrentUser.id()` がセッションからユーザーIDを返す。
3. ログインしていなければ `CurrentUser.id()` が 401（`ログインしてください`）を返す。**各機能は `currentUser.id()` を呼ぶだけ**で、ログインの方式を気にしなくてよい。

## API
| メソッド | パス | 内容 | 主なエラー |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | `{displayName, phoneNumber, password}` → 登録して `{userCode, displayName}`（201）。ログイン済みになる | 400（表示名が空・50文字超、電話番号の形が違う、パスワードが8〜64文字でない） / 409 `この電話番号はすでに登録されています` |
| POST | `/api/auth/login` | `{userCode, password}` → `{userCode, displayName}`。`userCode` にはユーザーIDか電話番号を入れる | 401 `ユーザーID（電話番号）またはパスワードが違います` |
| POST | `/api/auth/logout` | セッションを捨てる（204）。ログインしていなくても 204 | - |
| GET | `/api/users/me` | ログイン中のユーザー `{userCode, displayName, phoneNumber}`（未登録なら `phoneNumber` は `null`） | 401 |
| PUT | `/api/users/me` | `{displayName}` で表示名を変更。返事は GET と同じ形 | 400 / 401 |
| PUT | `/api/users/me/phone` | `{phoneNumber}` で電話番号を登録・変更。返事は GET と同じ形 | 400（形が違う） / 401 / 409（ほかの人が使っている） |
| GET | `/api/users/me/avatar-settings` | 本人のアイコンの設定 `{type, emoji, color, updatedAt}`（下の「アイコン」） | 401 |
| PUT | `/api/users/me/avatar` | `{emoji, color}` で絵文字のアイコンにする（204） | 400 `選べない絵文字です` / `選べない色です` / 401 |
| PUT | `/api/users/me/avatar/image` | `multipart/form-data` の `image` に JPEG を入れて、写真のアイコンにする（204） | 400 `写真を選んでください` / `写真が大きすぎます（200KBまで）` / `写真は JPEG で送ってください` / 401 |
| DELETE | `/api/users/me/avatar` | 頭文字に戻す（204） | 401 |
| GET | `/api/users/{userCode}/avatar` | その人のアイコンの画像。写真は JPEG、絵文字は SVG。何も決めていなければ 404 | 401 / 404 |
| GET | `/api/users/lookup?query=…` | 送金・請求の相手を、ユーザーIDか電話番号で探す（完全一致）。`{userCode, displayName}` を返す | 401 / 404 `ユーザーIDまたは電話番号が見つかりません` |

- 返事に `users.id` と `password_hash` は含めない。電話番号は本人（`/api/users/me`）にだけ返し、ほかの人を探す返事には含めない。
- 新規登録のとき、`users` と同じトランザクションで残高0円の口座（`accounts`）も作る（作らないと残高画面が 404 になる）。

## 電話番号
- DB（`users.phone_number`）には数字だけで保存する（ハイフンなし、0から始まる10〜11桁）。同じ番号は2人に登録できない（`UNIQUE`）。
- 入力は「090-1234-5678」「０９０ １２３４ ５６７８」のように、ハイフン・空白・全角数字があってもよい。サーバーで数字だけにそろえる（`user/PhoneNumber.java`。画面のチェックは `utils/userValidation.js`）。
- ログインと相手探しでは、入力が電話番号の形なら先に電話番号で探し、いなければユーザーIDで探す。
- 新規登録では必須。電話番号ができる前に登録した人（共通の DB にもともといた人）は空（`NULL`）で、設定画面から登録できる。
- 電話番号で相手を探せるので、ある番号が登録されているかは、ログインした人なら確かめられる。途中までの入力での候補は出さず、完全一致だけで探す。
- 画面では、本人の設定画面にだけ「090-1234-5678」の形で出す。送金・請求の確認画面などでは、相手の電話番号は出さない。

## パスワードの入力欄
- はじめは文字を隠し、欄の右に斜線の入った目のボタンを出す。押すと文字が見え、斜線が消える。もう一度押すと隠れる。
- アイコンは今の状態を表す（斜線あり＝隠れている）。
- ログインと新規登録の、すべてのパスワード欄に付く（部品は `components/UserField.jsx`）。

## アイコン
- 設定画面の「アイコンを変更する」から決める。選べるのは次の3つのどれか一つ。
  - **頭文字**（はじめの状態）：表示名の1文字目。
  - **絵文字と背景の色**：用意した絵文字20個・色8色から選ぶ（`user/AvatarOptions.java` と `features/avatar/avatarOptions.js` で同じものにそろえる）。それ以外はサーバーが 400 で断る。
  - **写真**：画面で真ん中を正方形に切り抜き、256×256 の JPEG にしてから送る。サーバーは中身が JPEG か（先頭が `FF D8 FF`）と、200KB 以下かを確かめる。
- DB は `users` の `avatar_emoji`・`avatar_color`・`avatar_image`（`BYTEA`）・`avatar_updated_at`（`V9__add_users_avatar.sql`）。絵文字と色はセットで、写真と絵文字は同時に入らない（`CHECK`）。
- 画面のアイコンは共通部品 `components/Avatar.jsx` に `userCode` を渡すと、`GET /api/users/{userCode}/avatar` の画像を頭文字の上に重ねる。読み込み中や 404 のときは頭文字のまま。設定・送金・請求・履歴・通知・グループなど、相手が出る画面で使う。
- 画像はブラウザが60秒覚えておく。自分のアイコンを変えたら、URL の `?v=` の番号を増やして（`api/avatarApi.js` の `refreshAvatars`）、どの画面も新しい画像を取り直す。ほかの人の画面には、最大60秒遅れて出る。
- 画像はログインしている人なら誰でも見られる（相手を探す API と同じく、ユーザーIDを知っていれば見られる）。
- 絵文字のアイコンは、サーバーが丸い背景に絵文字を描いた SVG にして返す。中に入るのは用意した絵文字と色だけなので、好きな文字や命令は入らない。返事には `X-Content-Type-Options: nosniff` を付ける。
- 履歴 API（`GET /api/transfers`）の返事に、アイコンを出すための相手のユーザーID（`partnerUserCode`）を足した（[transfer.md](transfer.md)）。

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
| CSRF | API は JSON（`Content-Type: application/json`）しか受け付けない。別サイトのフォームからは送れず、Cookie も `SameSite=Lax` で付かない。例外の写真の送信（`multipart/form-data`）は `PUT` なので、フォームからは送れない |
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
| `AvatarServiceTest`（7件） | 用意した絵文字・色だけ保存する・写真は JPEG で200KBまで・頭文字に戻す・いない人は 404・SVG の中身 |
| `AvatarControllerTest`（8件） | 写真は JPEG・絵文字は SVG で返す・決めていない人は 404・本人の設定・絵文字／写真の保存・頭文字に戻す・未ログインは 401 |
| `e2e/tests/avatar.spec.js` | 画面で絵文字と色・写真を決めるとほかの人の送金画面にも出て、頭文字に戻せる・用意していない絵文字や JPEG でないファイルは断る |

## まだやっていないこと
- ログインを何度も失敗したときのロック（総当たりの対策）
- パスワードの変更・再設定、退会
- 本番向けの対策（Spring Security の導入、CSRF トークン、HTTPS 前提の `Secure` Cookie など）
