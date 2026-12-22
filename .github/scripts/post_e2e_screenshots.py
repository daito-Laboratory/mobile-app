#!/usr/bin/env python3
"""E2E テストで撮った画面を、PR のコメントに貼る（CI 用）。

貼るのは「見た目が変わった画面」だけ。変更前（main）と変更後（この PR）を並べ、違う場所を赤で示した差分も付ける。
変わらなかった画面は貼らず、件数だけを書く。テストが失敗したときは、失敗した画面も貼る。

GitHub には、コメントへ画像を直接アップロードする API がないので、次の形にしている。
  1. 貼る画像を、専用ブランチ（e2e-screenshots）の pr-<PR番号>/ に保存する。コミットごとに別のアドレスになるので、
     あとから同じ PR を更新しても、古いコメントの画像は消えない。
  2. そのアドレスを載せたコメントを、PR に1つだけ作る（2回目からは同じコメントを更新する）。

環境変数
  REPO           owner/name（例：daito-Laboratory/mobile-app）
  PR             PR の番号
  AFTER_DIR      変更後の画面の置き場所（<名前>.png と、説明を書いた <名前>.txt、_result.txt）
  BEFORE_DIR     変更前の画面の置き場所（なくてもよい）
  DIFF_DIR       比べた結果の置き場所（compare-screenshots.js の出力。result.json と、変更ありの差分画像）
  GH_TOKEN       GitHub のトークン（contents: write と pull-requests: write が必要）
  E2E_RESULT     テストの結果（success / failure / cancelled）。なければ AFTER_DIR/_result.txt を読む
  RUN_URL        実行結果の URL（任意）
  HEAD_SHA       PR の最新コミット（任意）
  DRY_RUN        空でなければ、保存も投稿もせず、コメントの本文だけを出力する（手元の確認用）
  REMOTE_URL     画像を保存する Git の場所（既定は https://github.com/$REPO.git。手元の確認用）
  IMAGE_BASE_URL 画像のアドレスの先頭（手元で本文を見るときだけ指定。<kind>/<name>.png が続く）
"""

import base64
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

MARKER = "<!-- e2e-screenshots -->"
BRANCH = "e2e-screenshots"
NAME_RE = re.compile(r"^[0-9A-Za-z_-]+$")  # 画像のファイル名は、半角英数・ハイフン・アンダーバーだけを受け付ける
FAILED_PREFIX = "failed-"  # テストが失敗したときの画面（CI が failed-1.png のような名前で集める）
IMG_WIDTH = 200


def env(name, default=""):
    return os.environ.get(name, default)


def shot_names(directory):
    """置き場所にある画面の名前（.png を除いたもの）を、名前の順に返す。"""
    if not directory or not directory.is_dir():
        return []
    return sorted(p.stem for p in directory.glob("*.png") if NAME_RE.fullmatch(p.stem))


def caption_of(directory, name):
    """画面の説明（<名前>.txt）。なければ名前そのまま。"""
    txt = directory / f"{name}.txt"
    if txt.is_file():
        return txt.read_text(encoding="utf-8").strip().replace("\n", " ")[:200] or name
    return name


def esc(text):
    return html.escape(text, quote=True)


# ---- 何を貼るかを決める ----

def plan(after_dir, before_dir, diff_dir):
    """貼る画面を決める。戻り値：(比べた結果 or None, 貼る画面の一覧, 失敗した画面の一覧, 変更なしの件数, なくなった画面)"""
    after = shot_names(after_dir)
    failed = [n for n in after if n.startswith(FAILED_PREFIX)]
    normal = [n for n in after if not n.startswith(FAILED_PREFIX)]

    result_file = diff_dir / "result.json" if diff_dir else None
    if not (result_file and result_file.is_file()):
        return None, normal, failed, 0, []  # 変更前を撮れなかった（比べられない）

    data = json.loads(result_file.read_text(encoding="utf-8"))
    screens = data.get("screens", {})
    shown = [n for n in normal if screens.get(n, {}).get("status") in ("changed", "new")]
    same = sum(1 for n in normal if screens.get(n, {}).get("status") == "same")
    removed = [n for n in data.get("removed", []) if NAME_RE.fullmatch(n) and not n.startswith(FAILED_PREFIX)]
    return screens, shown, failed, same, removed


# ---- 画像を専用ブランチに保存する ----

def publish(files, repo, pr, remote_url):
    """files: [(種類, 名前, 元のファイル)] を pr-<PR>/<種類>/<名前>.png に保存し、保存したコミットの ID を返す。"""
    work = Path(tempfile.mkdtemp())
    token = env("GH_TOKEN")
    auth = []
    if token:
        basic = base64.b64encode(f"x-access-token:{token}".encode()).decode()
        auth = ["-c", f"http.https://github.com/.extraheader=AUTHORIZATION: basic {basic}"]

    def git(*args, check=True):
        return subprocess.run(["git", "-C", str(work), *auth, *args], check=check, capture_output=True, text=True)

    git("init", "-q")
    git("config", "user.name", "github-actions[bot]")
    git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
    git("remote", "add", "origin", remote_url)

    for attempt in range(1, 4):
        if git("ls-remote", "--exit-code", "--heads", "origin", BRANCH, check=False).returncode == 0:
            git("fetch", "-q", "--depth=1", "origin", BRANCH)
            git("checkout", "-q", "-B", BRANCH, "FETCH_HEAD")
        else:
            git("checkout", "-q", "--orphan", BRANCH)
        # この PR の前回の画像を消して、今回の画像だけにする
        git("rm", "-r", "-q", "--ignore-unmatch", "--", f"pr-{pr}")
        for kind, name, src in files:
            dest = work / f"pr-{pr}" / kind / f"{name}.png"
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(Path(src).read_bytes())
        git("add", "-A")
        git("commit", "-q", "-m", f"PR #{pr} の E2E スクリーンショット", check=False)
        if git("push", "-q", "origin", BRANCH, check=False).returncode == 0:
            return git("rev-parse", "HEAD").stdout.strip()
        if attempt == 3:
            sys.exit("画像を保存できませんでした")
        time.sleep(attempt * 3)


# ---- コメントの本文を作る ----

def build_body(ctx):
    """ctx：貼る画面や結果をまとめた辞書。本文（Markdown + HTML）を返す。"""
    url = lambda kind, name: f"{ctx['image_base']}/{kind}/{name}.png"
    after_dir, before_dir, diff_dir = ctx["after_dir"], ctx["before_dir"], ctx["diff_dir"]
    screens = ctx["screens"]

    icons = {"success": ("✅", "E2E テストはすべて成功しました。"),
             "failure": ("❌", "E2E テストに失敗したものがあります。"),
             "cancelled": ("⚪", "E2E テストは中止されました。")}
    icon, text = icons.get(ctx["result"], ("⚠️", "E2E テストの結果を取得できませんでした。"))
    line = text
    if ctx["run_url"]:
        line += f" [実行結果を見る]({ctx['run_url']})"
    if ctx["head_sha"]:
        line += f"（コミット `{ctx['head_sha'][:7]}`）"

    out = [MARKER, f"## {icon} 画面の E2E テスト", "", line, ""]

    if screens is None:
        out += ["変更前（main）の画面を撮れなかったので、**比べられませんでした**。変更後の画面をすべて貼ります。", ""]
    else:
        changed = [n for n in ctx["shown"] if screens[n]["status"] == "changed"]
        new = [n for n in ctx["shown"] if screens[n]["status"] == "new"]
        total = len(ctx["shown"]) + ctx["same"]
        if not ctx["shown"]:
            out += [f"### ✅ 見た目が変わった画面はありません", "",
                    f"変更前（main）と変更後（この PR）を、{total} 件の画面で比べて、すべて同じでした。", ""]
        else:
            parts = []
            if changed:
                parts.append(f"🟡 変更あり **{len(changed)}** 件")
            if new:
                parts.append(f"🆕 新しい画面 **{len(new)}** 件")
            out += ["### 変更前（main）と変更後（この PR）の比較", "",
                    "、".join(parts) + f"（変更のなかった {ctx['same']} 件の画面は貼っていません）", ""]
        if ctx["removed"]:
            out += ["⚪ 変更後になくなった画面：" + "、".join(f"`{n}`" for n in ctx["removed"]), ""]

        if ctx["shown"]:
            out += ["<table>", "<tr><th>画面</th><th>変更前（main）</th><th>変更後（この PR）</th><th>差分（赤が違う場所）</th></tr>"]
            for n in ctx["shown"]:
                info = screens[n]
                cap = esc(caption_of(after_dir, n))
                if info["status"] == "new":
                    label, before_cell = "🆕 新しい画面", "<sub>（変更前にはない画面）</sub>"
                else:
                    label = f"🟡 変更あり（{info['diffPercent']}%）"
                    before_cell = f'<img src="{url("before", n)}" width="{IMG_WIDTH}" alt="変更前：{cap}">'
                diff_cell = "—"
                if info["status"] == "changed" and (diff_dir / f"{n}.png").is_file():
                    diff_cell = f'<img src="{url("diff", n)}" width="{IMG_WIDTH}" alt="差分：{cap}">'
                elif info.get("note"):
                    diff_cell = f"<sub>{esc(info['note'])}</sub>"
                out.append(
                    f'<tr><td valign="top"><b>{cap}</b><br>{label}</td>'
                    f'<td align="center" valign="top">{before_cell}</td>'
                    f'<td align="center" valign="top"><img src="{url("after", n)}" width="{IMG_WIDTH}" alt="変更後：{cap}"></td>'
                    f'<td align="center" valign="top">{diff_cell}</td></tr>')
            out += ["</table>", ""]

    # 比べられなかったときは、変更後の画面をすべて並べる
    if screens is None and ctx["shown"]:
        out.append("<table>")  # ※ HTML の表の途中に空行を入れない（GitHub で表が崩れるため）
        for i, n in enumerate(ctx["shown"]):
            cap = esc(caption_of(after_dir, n))
            if i % 3 == 0:
                out.append("<tr>")
            out.append(f'<td align="center" valign="top"><img src="{url("after", n)}" width="240" alt="{cap}"><br><sub>{cap}</sub></td>')
            if i % 3 == 2 or i == len(ctx["shown"]) - 1:
                out.append("</tr>")
        out += ["</table>", ""]

    if ctx["failed"]:
        out += ["### ❌ 失敗したときの画面", "", "<table><tr>"]
        for n in ctx["failed"]:
            cap = esc(caption_of(after_dir, n))
            out.append(f'<td align="center" valign="top"><img src="{url("after", n)}" width="240" alt="{cap}"><br><sub>{cap}</sub></td>')
        out += ["</tr></table>", ""]

    out.append(
        f"<sub>画像は専用ブランチ `{BRANCH}` に保存しています。灰色の箇所は、毎回変わる値（日時・ランダムなID）を隠したものです。"
        "PR を更新するたびに、このコメントが更新されます。</sub>")
    return "\n".join(out)


# ---- PR にコメントする ----

def post_comment(repo, pr, body):
    with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False, encoding="utf-8") as f:
        f.write(body)
        path = f.name
    found = subprocess.run(
        ["gh", "api", f"repos/{repo}/issues/{pr}/comments", "--paginate", "--jq",
         f'.[] | select(.body | contains("{MARKER}")) | .id'],
        check=True, capture_output=True, text=True).stdout.split()
    if found:
        subprocess.run(["gh", "api", "-X", "PATCH", f"repos/{repo}/issues/comments/{found[0]}", "-F", f"body=@{path}"],
                       check=True, capture_output=True)
        print(f"コメントを更新しました（{found[0]}）")
    else:
        subprocess.run(["gh", "api", "-X", "POST", f"repos/{repo}/issues/{pr}/comments", "-F", f"body=@{path}"],
                       check=True, capture_output=True)
        print("コメントを作りました")


def main():
    repo, pr = env("REPO"), env("PR")
    after = Path(env("AFTER_DIR"))
    if not (repo and pr and env("AFTER_DIR")):
        sys.exit("REPO・PR・AFTER_DIR が必要です")
    before = Path(env("BEFORE_DIR")) if env("BEFORE_DIR") else None
    diff = Path(env("DIFF_DIR")) if env("DIFF_DIR") else None
    dry = bool(env("DRY_RUN"))

    result = env("E2E_RESULT")
    if not result and (after / "_result.txt").is_file():
        result = (after / "_result.txt").read_text().strip()

    screens, shown, failed, same, removed = plan(after, before, diff)

    # 貼る画像（種類, 名前, 元のファイル）。比べた結果がないときは、変更後の画面をすべて貼る
    files = []
    for n in shown:
        files.append(("after", n, after / f"{n}.png"))
        if screens is not None:
            if screens[n]["status"] == "changed":
                files.append(("before", n, before / f"{n}.png"))
                if (diff / f"{n}.png").is_file():
                    files.append(("diff", n, diff / f"{n}.png"))
    files += [("after", n, after / f"{n}.png") for n in failed]

    sha = "DRYRUN"
    if files and not dry:
        sha = publish(files, repo, pr, env("REMOTE_URL", f"https://github.com/{repo}.git"))

    ctx = {
        "after_dir": after, "before_dir": before, "diff_dir": diff or Path("/nonexistent"),
        "screens": screens, "shown": shown, "failed": failed, "same": same, "removed": removed,
        "result": result, "run_url": env("RUN_URL"), "head_sha": env("HEAD_SHA"),
        "image_base": env("IMAGE_BASE_URL") or f"https://raw.githubusercontent.com/{repo}/{sha}/pr-{pr}",
    }
    body = build_body(ctx)
    if dry:
        print(body)
        return
    post_comment(repo, pr, body)


if __name__ == "__main__":
    main()
