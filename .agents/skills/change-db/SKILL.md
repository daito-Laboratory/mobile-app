---
name: change-db
description: DB のテーブルや列、デモデータを変える手順。db/init の SQL を編集するとき、Entity に項目を足すときに使う。
---

# DB を変える

テーブルは `db/init/` の SQL で作る。SQL、デモデータ、Entity のどれかだけを変えると、DB の作成かバックエンドの起動でエラーになる。

## 手順

1. **テーブルを変える**：`db/init/01_schema.sql` を直接編集する。列の意味をコメントに書く。
2. **デモデータを合わせる**：`db/init/02_seed.sql` のすべての `INSERT` を確認する。`NOT NULL` の列を足したら、ここにも値を入れる。
3. **Entity を合わせる**：対応する Entity（`Account`、`Transfer`）を直す。`users` には Entity がない。`JdbcTemplate` で書いた SQL（`UserRepository`、`HomeRepository`、`TransferHistoryRepository`）も直す。
4. **DB を作り直して確認する**：`db/init/` の SQL は、DB が空のときしか実行されない。

   ```bash
   docker compose down -v       # 手元の DB のデータがすべて消える
   docker compose up -d
   docker compose logs db       # ERROR がないことを確認
   cd backend && ./mvnw spring-boot:run   # 起動できれば Entity と合っている
   ```

   `down -v` はデータを消すので、AI が実行するときは先に利用者へ確認する。
   `./mvnw test` は DB を使わないので、テストが通っても SQL の間違いは見つからない。
5. **ドキュメントを直す**：`docs/<機能>.md` と、テーブルの役割が変わるなら `docs/architecture.md` の「4. データ」。
6. **PR に書く**：全員が DB を作り直す必要があるので、手順4のコマンドと「データが消える」ことを PR の説明に入れる。
   テーブルや列を**足すだけ**の変更なら、データを残したまま取り込む方法（足した部分の SQL だけを流す）も書く。やり方は `README.md` の「手元のデータを残したまま、DB の変更を取り込む」。
