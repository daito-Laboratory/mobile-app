#!/usr/bin/env bash
# E2E テストで撮った画面を、PR のコメントに貼る（CI 用）。
#
# GitHub には、コメントへ画像を直接アップロードする API がないので、次の形にしている。
#   1. 画像を専用ブランチ（e2e-screenshots）の pr-<PR番号>/ に保存する（コミットごとに別のアドレスになるので、
#      あとから同じ PR を更新しても、古いコメントの画像は消えない）
#   2. そのアドレスを載せたコメントを、PR に1つだけ作る（2回目からは同じコメントを更新する）
#
# 環境変数:
#   REPO         owner/name（例：daito-Laboratory/mobile-app）
#   PR           PR の番号
#   SHOTS_DIR    撮った画面の置き場所（<名前>.png と、説明を書いた <名前>.txt）
#   GH_TOKEN     GitHub のトークン（contents: write と pull-requests: write が必要）
#   E2E_RESULT   E2E の結果（success / failure / cancelled）
#   RUN_URL      実行結果の URL（任意）
#   HEAD_SHA     PR の最新コミット（任意）
#   DRY_RUN      空でなければ、保存も投稿もせず、コメントの本文だけを出力する（手元の確認用）
#   REMOTE_URL   画像を保存する Git の場所（既定は https://github.com/$REPO.git。手元の確認用）

set -euo pipefail

: "${REPO:?REPO が必要です}" "${PR:?PR が必要です}" "${SHOTS_DIR:?SHOTS_DIR が必要です}"
RESULT="${E2E_RESULT:-unknown}"
RUN_URL="${RUN_URL:-}"
HEAD_SHA="${HEAD_SHA:-}"
DRY_RUN="${DRY_RUN:-}"
REMOTE_URL="${REMOTE_URL:-https://github.com/$REPO.git}"
BRANCH="e2e-screenshots"
MARKER="<!-- e2e-screenshots -->"
COLUMNS=3

# 画像のファイル名は、半角英数・ハイフン・アンダーバーだけを受け付ける（テストが作るファイル名なので念のため）
shopt -s nullglob
shots=()
for f in "$SHOTS_DIR"/*.png; do
  [[ "$(basename "$f")" =~ ^[0-9A-Za-z_-]+\.png$ ]] && shots+=("$f")
done

# ---- 1. 画像を専用ブランチに保存する ----
SHA="DRYRUN"
if [ "${#shots[@]}" -gt 0 ] && [ -z "$DRY_RUN" ]; then
  work="$(mktemp -d)"
  git -C "$work" init -q
  git -C "$work" config user.name "github-actions[bot]"
  git -C "$work" config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  git -C "$work" remote add origin "$REMOTE_URL"
  auth=()
  if [ -n "${GH_TOKEN:-}" ]; then
    auth=(-c "http.https://github.com/.extraheader=AUTHORIZATION: basic $(printf 'x-access-token:%s' "$GH_TOKEN" | base64 -w0)")
  fi
  g() { git -C "$work" "${auth[@]}" "$@"; }

  for attempt in 1 2 3; do
    if g ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
      g fetch -q --depth=1 origin "$BRANCH"
      git -C "$work" checkout -q -B "$BRANCH" FETCH_HEAD
    else
      git -C "$work" checkout -q --orphan "$BRANCH"
    fi
    # この PR の前回の画像を消して、今回の画像だけにする
    git -C "$work" rm -r -q --ignore-unmatch -- "pr-$PR"
    mkdir -p "$work/pr-$PR"
    cp "${shots[@]}" "$work/pr-$PR/"
    git -C "$work" add -A
    git -C "$work" commit -q -m "PR #$PR の E2E スクリーンショット" || true
    if g push -q origin "$BRANCH"; then break; fi
    [ "$attempt" -lt 3 ] || { echo "画像を保存できませんでした" >&2; exit 1; }
    sleep $((attempt * 3))
  done
  SHA="$(git -C "$work" rev-parse HEAD)"
fi

# ---- 2. コメントの本文を作る ----
html_escape() { sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g' -e 's/"/\&quot;/g'; }

case "$RESULT" in
  success)   icon="✅"; text="E2E テストはすべて成功しました。" ;;
  failure)   icon="❌"; text="E2E テストに失敗したものがあります。" ;;
  cancelled) icon="⚪"; text="E2E テストは中止されました。" ;;
  *)         icon="⚠️"; text="E2E テストの結果を取得できませんでした。" ;;
esac

body="$(mktemp)"
{
  echo "$MARKER"
  echo "## $icon 画面の E2E テスト"
  echo
  line="$text"
  [ -n "$RUN_URL" ] && line="$line [実行結果を見る]($RUN_URL)"
  [ -n "$HEAD_SHA" ] && line="$line（コミット \`${HEAD_SHA:0:7}\`）"
  echo "$line"
  echo
  if [ "${#shots[@]}" -eq 0 ]; then
    echo "撮れた画面はありません。テストが始まる前に失敗した可能性があるので、実行結果を確認してください。"
  else
    echo "<table>"
    i=0
    for f in "${shots[@]}"; do
      name="$(basename "$f" .png)"
      caption="$name"
      [ -f "$SHOTS_DIR/$name.txt" ] && caption="$(head -c 200 "$SHOTS_DIR/$name.txt" | tr -d '\r\n')"
      caption="$(printf '%s' "$caption" | html_escape)"
      if [ $((i % COLUMNS)) -eq 0 ]; then echo "<tr>"; fi
      echo "<td align=\"center\" valign=\"top\"><img src=\"https://raw.githubusercontent.com/$REPO/$SHA/pr-$PR/$name.png\" width=\"240\" alt=\"$caption\"><br><sub>$caption</sub></td>"
      i=$((i + 1))
      if [ $((i % COLUMNS)) -eq 0 ]; then echo "</tr>"; fi
    done
    if [ $((i % COLUMNS)) -ne 0 ]; then echo "</tr>"; fi
    echo "</table>"
  fi
  echo
  echo "<sub>画像は専用ブランチ \`$BRANCH\` に保存しています（PR を更新するたびに、このコメントが更新されます）。</sub>"
} > "$body"

if [ -n "$DRY_RUN" ]; then
  cat "$body"
  exit 0
fi

# ---- 3. PR にコメントする（あれば更新、なければ作る）----
id="$(gh api "repos/$REPO/issues/$PR/comments" --paginate --jq ".[] | select(.body | contains(\"$MARKER\")) | .id" | sed -n 1p)"
if [ -n "$id" ]; then
  gh api -X PATCH "repos/$REPO/issues/comments/$id" -F body=@"$body" >/dev/null
  echo "コメントを更新しました（$id）"
else
  gh api -X POST "repos/$REPO/issues/$PR/comments" -F body=@"$body" >/dev/null
  echo "コメントを作りました"
fi
