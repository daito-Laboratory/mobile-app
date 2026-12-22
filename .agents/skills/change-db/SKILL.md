---
name: change-db
description: DB のテーブルや列、デモデータを変える手順。db/init の SQL やマイグレーション（db/migrations）を編集するとき、Entity に項目を足すときに使う。
---

# DB を変える

テーブルの形は2か所に書く。どちらか一方だけを直すと CI（「マイグレーションの確認」）が ✗ になる。

| 場所 | 使われ方 |
| --- | --- |
| `db/init/01_schema.sql` | 各自の PC や CI で、空の DB に全部のテーブルを作る（今の完成形） |
| `db/migrations/V<番号>__<内容>.sql` | 前の形からの差分。`main` に入ると、共通のクラウド DB（Neon）に自動で流れる（`.github/workflows/migrate.yml`） |

SQL、マイグレーション、デモデータ、Entity のどれかだけを変えると、DB の作成かバックエンドの起動でエラーになる。

## 手順

1. **テーブルを変える**：`db/init/01_schema.sql` を直接編集する。列の意味をコメントに書く。
2. **マイグレーションを足す**：同じ変更を、前の形からの差分として `db/migrations/V<番号>__<内容>.sql` に書く。
   - 番号は `main` の最新の次（先に `main` を取り込む。同じ番号が2つあると反映が止まる）。内容は英小文字と `_`（例：`V3__add_users_nickname.sql`）
   - `BEGIN` / `COMMIT` は書かない（1ファイルずつ自動でトランザクションになり、失敗すれば取り消される）
   - 共通の DB にはデータが入っている。`NOT NULL` の列を足すときは `DEFAULT` を付けるか、同じファイルで既存の行を `UPDATE` してから `NOT NULL` にする
   - **`main` に入ったファイルは書き換えない・消さない**（共通の DB には流れ済み）。直したいときは次の番号のファイルを足す
   - 手元での確認：`BASE_REF=origin/main bash .github/scripts/check-migrations.sh`（Docker だけで動く。手元の DB や共通の DB には触らない）
3. **デモデータを合わせる**：デモデータは各自の DB 用で、共通の DB には入らない。`db/init/02_seed.sql` のすべての `INSERT` を確認する。`NOT NULL` の列を足したら、ここにも値を入れる。
4. **Entity を合わせる**：対応する Entity（`Account`、`Transfer`）を直す。`users` には Entity がない。`JdbcTemplate` で書いた SQL（`UserRepository`、`HomeRepository`、`TransferHistoryRepository`）も直す。
5. **DB を作り直して確認する**：`db/init/` の SQL は、DB が空のときしか実行されない。

   ```bash
   docker compose down -v       # 手元の DB のデータがすべて消える
   docker compose up -d
   docker compose logs db       # ERROR がないことを確認
   cd backend && ./mvnw spring-boot:run   # 起動できれば Entity と合っている
   ```

   `down -v` はデータを消すので、AI が実行するときは先に利用者へ確認する。
   `./mvnw test` は DB を使わないので、テストが通っても SQL の間違いは見つからない。
6. **ドキュメントを直す**：`docs/<機能>.md` と、テーブルの役割が変わるなら `docs/architecture.md` の「4. データ」。
7. **PR に書く**：手元の DB を使う人は作り直す必要があるので、手順5のコマンドと「データが消える」ことを PR の説明に入れる。共通の DB を使う人は、マージ後に自動で反映されるので作業はいらない。
8. **マージ後**：GitHub の「Actions」タブの「共通 DB へのマイグレーション」が ✓ になったか見る。✗ なら共通の DB は前の形のまま（そのファイルは取り消されている）なので、DB の担当者に知らせる。

共通の DB（`.env.neon`）は手順5のようには作り直さない（みんなのデータが消える）。SQL を手で流すのも、AI が行うときは先に利用者へ確認する。
