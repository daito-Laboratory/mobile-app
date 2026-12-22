---
name: add-api
description: バックエンドに API を追加・変更し、画面から呼べるようにする手順。新しいエンドポイントを作るとき、既存の API の入力や返事を変えるときに使う。
---

# API を追加する

お手本は残高機能。迷ったら同じ形にそろえる。

- `backend/src/main/java/com/mobileapp/backend/balance/`
- `backend/src/test/java/com/mobileapp/backend/balance/`
- `frontend/src/features/balance/balanceApi.js`

## 手順

1. **仕様を決める**：URL、入力、返事、エラーを `docs/<機能>.md` に書く。ファイルがなければ `docs/balance.md` の「4. API」にならって作る。
2. **テーブルを変えるか確認する**：変えるなら、先に `change-db` の手順を行う。
3. **バックエンドを書く**（`backend/.../<機能>/`）
   - `XxxRequest`：入力の record。`@NotNull(message = "…")` などで日本語のメッセージを付ける
   - `XxxResponse`：返事の record。`users.id` は入れない
   - `XxxController`：`@Valid` で入力をチェックし、本人は `currentUser.id()` で取る
   - `XxxService`：業務ルール。DB を変えるメソッドには `@Transactional` を付ける
   - `XxxRepository`：テーブルの読み書き
4. **エラーを返す**：`ResponseStatusException` を使う。

   | 場面 | ステータス |
   | --- | --- |
   | 入力が正しくない | 400 |
   | ログインしていない | 401（`currentUser.id()` が返す） |
   | 対象がない | 404 |
   | 残高不足など、業務ルールに合わない | 422 |

5. **テストを書く**（どちらも DB なしで動く形）
   - Service：Repository をモックにする（例：`BalanceServiceTest`）
   - Controller：`@WebMvcTest` と `@Import(CurrentUser.class)`。ログイン済みの状態は `.sessionAttr(CurrentUser.SESSION_KEY, 1L)` で作る（例：`BalanceControllerTest`）
   - 成功だけでなく、エラーになる場合も確かめる
6. **画面側の関数を作る**：その機能の `〜Api.js`（`frontend/src/features/<機能>/` か `frontend/src/api/`）に、`api/client.js` の `api` を使って書く。
7. **確認する**
   - `cd backend && ./mvnw test`
   - `cd frontend && npm run lint && npm run build`
   - DB と API を起動し、ログインして実際に呼ぶ（デモユーザーを使う）

   ```bash
   curl -c /tmp/cookie.txt -H "Content-Type: application/json" \
     -d '{"userCode":"alice","password":"password123"}' http://localhost:8080/api/auth/login
   curl -b /tmp/cookie.txt http://localhost:8080/api/balance
   ```
