#!/usr/bin/env bash
# DB・バックエンドの起動確認（CI 用。手元でも動かせる）
#
# 1. 空の DB に db/init/*.sql を順に流す（テーブル定義・デモデータにエラーがないか）
# 2. バックエンドを起動する（ddl-auto: validate なので、コードとテーブルがずれていると起動しない）
# 3. ログイン・新規登録・残高・履歴・お知らせを HTTP で呼んで確かめる
#
# 使う環境変数（docker-compose.yml / .env と同じ名前）:
#   DB_HOST（既定 localhost）, POSTGRES_PORT（5432）, POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD（いずれも mobileapp）
#   MVN: Maven のコマンド（既定 ./mvnw）
# 手元で試すとき: docker compose down -v && docker compose up -d のあと、
#   set -a; . ./.env; set +a; bash .github/scripts/smoke-test.sh
# ※ 空の DB が前提。データが入っているとテーブルの作成でエラーになる。

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export DB_HOST="${DB_HOST:-localhost}"
export POSTGRES_PORT="${POSTGRES_PORT:-5432}"
export POSTGRES_DB="${POSTGRES_DB:-mobileapp}"
export POSTGRES_USER="${POSTGRES_USER:-mobileapp}"
export POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-mobileapp}"
# 手元の空の DB を使うので暗号化は求めない（.env.neon の require を上書きする）
export DB_SSLMODE="${DB_SSLMODE:-prefer}"
MVN="${MVN:-./mvnw}"
BASE="http://localhost:8080"
LOG="$(mktemp)"
JAR="$(mktemp)"

cleanup() {
  if [ -n "${BACKEND_PID:-}" ]; then kill "$BACKEND_PID" 2>/dev/null || true; fi
  pkill -f "com.mobileapp.backend.BackendApplication" 2>/dev/null || true
  rm -f "$JAR"
}
trap cleanup EXIT

echo "== 1. DB の初期化（db/init/*.sql）"
command -v psql >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq postgresql-client; }
export PGPASSWORD="$POSTGRES_PASSWORD"
for f in "$ROOT"/db/init/*.sql; do
  echo "   $(basename "$f")"
  psql -h "$DB_HOST" -p "$POSTGRES_PORT" -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -q -f "$f"
done

echo "== 2. バックエンドの起動"
(cd "$ROOT/backend" && exec $MVN -B -q spring-boot:run) > "$LOG" 2>&1 &
BACKEND_PID=$!
for i in $(seq 1 90); do
  if curl -s -m 3 "$BASE/api/health" 2>/dev/null | grep -q '"database":"ok"'; then break; fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then echo "バックエンドが止まりました"; tail -40 "$LOG"; exit 1; fi
  sleep 2
done

fail=0
# req メソッド パス [JSON] → 「本文 [ステータス]」を出力。ログインの Cookie は $JAR に保存して使い回す
req() {
  local args=(-s -m 10 -b "$JAR" -c "$JAR" -X "$1" -w ' [%{http_code}]')
  if [ -n "${3:-}" ]; then args+=(-H 'Content-Type: application/json' -d "$3"); fi
  curl "${args[@]}" "$BASE$2"
}
# check 名前 期待する文字列（正規表現）実際の出力
check() {
  if grep -Eq -- "$2" <<<"$3"; then echo "OK   $1"; else echo "NG   $1"; echo "     期待: $2"; echo "     実際: $3"; fail=1; fi
}

echo "== 3. API の確認"
check "ヘルス：DB につながっている"        '"database":"ok"'            "$(req GET /api/health)"
check "未ログインは入れない（401）"         '\[401\]$'                   "$(req GET /api/users/me)"
check "パスワードが違えばログインできない"   '\[401\]$'                   "$(req POST /api/auth/login '{"userCode":"alice","password":"wrong-password"}')"
check "デモユーザー alice でログインできる"  '"userCode":"alice".*\[200\]$' "$(req POST /api/auth/login '{"userCode":"alice","password":"password123"}')"
check "ログイン中のユーザーを取れる"        '"userCode":"alice".*\[200\]$' "$(req GET /api/users/me)"
check "残高を取れる"                        '"balance":[0-9]+.*\[200\]$' "$(req GET /api/balance)"
check "使いすぎ：今月の合計を取れる"        '"monthlyLimit":30000,.*"status":"[A-Z]+".*\[200\]$' "$(req GET /api/budget)"
check "使いすぎ：支出を記録できる"          '"category":"SHOPPING".*\[201\]$' "$(req POST /api/budget/expenses "{\"category\":\"SHOPPING\",\"amount\":100,\"spentOn\":\"$(TZ=Asia/Tokyo date +%F)\"}")"
check "使いすぎ：上限を変えられる"          '"monthlyLimit":50000,.*\[200\]$' "$(req PUT /api/budget '{"monthlyLimit":50000}')"
check "履歴を取れる"                        '^\[.*\] \[200\]$'           "$(req GET /api/transfers)"
check "お知らせを取れる"                    '"type":"TRANSFER_RECEIVED".*\[200\]$' "$(req GET /api/notifications)"
check "お知らせの未読の件数を取れる"        '"count":[0-9]+.*\[200\]$'   "$(req GET /api/notifications/unread-count)"
check "請求リンクを作れる"                  '"token":"[A-Za-z0-9_-]{22}".*\[201\]$' "$(req POST /api/payment-links '{"amount":1500,"requestId":"0d9b3c52-6f0e-4a53-9a52-3f1d2c7b8e10"}')"
check "ログアウトできる"                    '\[204\]$'                   "$(req POST /api/auth/logout)"
check "ログアウト後は入れない（401）"        '\[401\]$'                   "$(req GET /api/users/me)"
check "新規登録でユーザーIDが発行される"     '"userCode":"[a-z0-9]{8}".*\[201\]$' "$(req POST /api/auth/signup '{"displayName":"テスト","password":"password123"}')"
check "新規登録した人の残高は0円"           '"balance":0,.*\[200\]$'     "$(req GET /api/balance)"
check "新規登録した人の履歴は空"            '^\[\] \[200\]$'             "$(req GET /api/transfers)"

if [ "$fail" -ne 0 ]; then
  echo; echo "== バックエンドのログ（末尾）"; tail -40 "$LOG"
  exit 1
fi
echo "すべて OK"
