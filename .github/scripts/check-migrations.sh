#!/usr/bin/env bash
# マイグレーションの確認（CI 用。手元でも動かせる。Docker だけあればよい）
#
# db/migrations/ を空の DB に順に流した結果と、db/init/01_schema.sql で作った結果が同じかを比べる。
# 片方だけ直すと、共通の DB（マイグレーションで変わる）と各自の DB（db/init で作る）の形がずれるため。
#
# BASE_REF（例: origin/main）を渡すと、main にすでにあるマイグレーションを書き換え・削除していないかも確かめる。
#   main に入ったファイルは共通の DB に流れているので、書き換えても反映されず、次の反映が止まる。
#
# 手元で試すとき: BASE_REF=origin/main bash .github/scripts/check-migrations.sh
# 使い捨ての PostgreSQL を1つ起動して、終わったら消す（手元の DB や共通の DB には触らない）。

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PG_IMAGE="${PG_IMAGE:-postgres:16}"
FLYWAY_IMAGE="flyway/flyway:13.15.0"
NAME="check-migrations-$$"
WORK="$(mktemp -d)"

cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

psql_in() { docker exec -i "$NAME" psql -U check -v ON_ERROR_STOP=1 -q "$@"; }

if [ -n "${BASE_REF:-}" ]; then
  echo "== 0. main にあるマイグレーションを書き換えていないか（${BASE_REF} と比べる）"
  changed="$(git -C "$ROOT" diff --name-status --diff-filter=MDR "${BASE_REF}...HEAD" -- db/migrations)"
  if [ -n "$changed" ]; then
    echo "NG   main にすでにあるマイグレーションを書き換え・削除・名前変更している"
    echo "$changed"
    echo "共通の DB には流れ済みなので、直したいときは新しい番号のファイル（V<次の番号>__〜.sql）を足す"
    exit 1
  fi
  echo "OK   書き換えなし（足しただけ）"
fi

echo "== 1. 使い捨ての DB を起動（${PG_IMAGE}）"
docker run -d --name "$NAME" -e POSTGRES_USER=check -e POSTGRES_PASSWORD=check -e POSTGRES_DB=check "$PG_IMAGE" >/dev/null
for i in $(seq 1 30); do
  if docker exec "$NAME" pg_isready -U check -d check -q 2>/dev/null; then break; fi
  sleep 1
done
sleep 2
psql_in -d check -c "CREATE DATABASE from_init" -c "CREATE DATABASE from_migrations"

echo "== 2. db/init/01_schema.sql で作る"
psql_in -d from_init < "$ROOT/db/init/01_schema.sql"

echo "== 3. db/migrations/ を順に流す（Flyway）"
# --network container: で、上の DB と同じネットワークに入る（Mac でも Linux でも localhost でつながる）
docker run --rm --network "container:$NAME" -v "$ROOT/db/migrations:/flyway/migrations:ro" \
  "$FLYWAY_IMAGE" -locations=filesystem:/flyway/migrations -url=jdbc:postgresql://localhost:5432/from_migrations -user=check -password=check \
  -validateMigrationNaming=true migrate | grep -E "Successfully|Migrating|ERROR" || true
# 失敗したときに Flyway の結果で止める（上の grep は表示だけ）
docker run --rm --network "container:$NAME" -v "$ROOT/db/migrations:/flyway/migrations:ro" \
  "$FLYWAY_IMAGE" -locations=filesystem:/flyway/migrations -url=jdbc:postgresql://localhost:5432/from_migrations -user=check -password=check \
  -validateMigrationNaming=true validate >/dev/null

echo "== 4. 2つの DB のテーブルの形を比べる"
dump() {
  # Flyway の記録用テーブルと、pg_dump が毎回ランダムに付ける行（\restrict）は比べない
  docker exec "$NAME" pg_dump -U check -s --no-owner --exclude-table=flyway_schema_history "$1" \
    | grep -v -E '^--|^$|^\\(un)?restrict '
}
dump from_init > "$WORK/init.sql"
dump from_migrations > "$WORK/migrations.sql"

if diff -u "$WORK/init.sql" "$WORK/migrations.sql" > "$WORK/diff.txt"; then
  echo "OK   db/migrations/ を流した結果と db/init/01_schema.sql が同じ"
else
  echo "NG   db/migrations/ を流した結果と db/init/01_schema.sql が違う（- が db/init、+ がマイグレーション）"
  cat "$WORK/diff.txt"
  echo
  echo "テーブルを変えたら、01_schema.sql と db/migrations/V<番号>__<内容>.sql の両方を直す（.agents/skills/change-db/SKILL.md）"
  exit 1
fi
