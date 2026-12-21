"""README の「各メンバーの作業場所」表を、GitHub 上のブランチと PR から自動生成する。

- メンバーと GitHub ユーザー名の対応は .github/members.json に書く
- PR はその作成者、PR のないブランチは最新コミットの作成者でメンバーを判定する
- main と、main から進んでいないブランチは表示しない
"""

import json
import os
import re
import urllib.request

REPO = os.environ["GITHUB_REPOSITORY"]
TOKEN = os.environ["GITHUB_TOKEN"]
API = "https://api.github.com"
WEB = f"https://github.com/{REPO}"
README = "README.md"
START = "<!-- WORKPLACES:START -->"
END = "<!-- WORKPLACES:END -->"


def get(path):
    req = urllib.request.Request(
        f"{API}{path}",
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Accept": "application/vnd.github+json",
        },
    )
    with urllib.request.urlopen(req) as res:
        return json.load(res)


def get_all(path):
    items, page = [], 1
    sep = "&" if "?" in path else "?"
    while True:
        batch = get(f"{path}{sep}per_page=100&page={page}")
        items += batch
        if len(batch) < 100:
            return items
        page += 1


def branch_link(name):
    return f"[{name}]({WEB}/tree/{name})"


def pr_link(pr):
    return f"[#{pr['number']}]({pr['html_url']})"


def main():
    with open(".github/members.json", encoding="utf-8") as f:
        members = json.load(f)
    login_to_member = {
        login.lower(): m["name"] for m in members for login in m["github"]
    }

    default = get(f"/repos/{REPO}")["default_branch"]
    prs = get_all(f"/repos/{REPO}/pulls?state=open")
    pr_by_branch = {
        pr["head"]["ref"]: pr for pr in prs if pr["head"]["repo"]
        and pr["head"]["repo"]["full_name"] == REPO
    }

    # 名前 -> [(ブランチ, PR or None)]
    work = {m["name"]: [] for m in members}
    others = []  # (ユーザー名, ブランチ, PR or None)

    for br in get_all(f"/repos/{REPO}/branches"):
        name = br["name"]
        if name == default:
            continue
        pr = pr_by_branch.get(name)
        if pr is None:
            cmp = get(f"/repos/{REPO}/compare/{default}...{urllib.request.quote(name, safe='')}")
            if cmp["ahead_by"] == 0:
                continue
            commit = get(f"/repos/{REPO}/commits/{br['commit']['sha']}")
            login = (commit.get("author") or {}).get("login") or commit["commit"]["author"]["name"]
        else:
            login = pr["user"]["login"]
        member = login_to_member.get(login.lower())
        if member:
            work[member].append((name, pr))
        else:
            others.append((login, name, pr))

    rows = [
        "| 担当 | 名前 | ブランチ | PR |",
        "| --- | --- | --- | --- |",
    ]
    for m in members:
        items = work[m["name"]]
        if items:
            branches = "<br>".join(branch_link(b) for b, _ in items)
            pulls = "<br>".join(pr_link(p) if p else "-" for _, p in items)
        else:
            branches, pulls = "（未作成）", "（未作成）"
        rows.append(f"| {m['role']} | {m['name']} | {branches} | {pulls} |")
    for login, b, p in others:
        rows.append(f"| - | {login} | {branch_link(b)} | {pr_link(p) if p else '-'} |")

    table = "\n".join(rows)

    with open(README, encoding="utf-8") as f:
        text = f.read()
    pattern = re.compile(re.escape(START) + r".*?" + re.escape(END), re.S)
    if not pattern.search(text):
        raise SystemExit(f"{README} に {START} / {END} が見つかりません")
    new = pattern.sub(lambda _: f"{START}\n{table}\n{END}", text)
    if new != text:
        with open(README, "w", encoding="utf-8") as f:
            f.write(new)
        print("README を更新しました")
    else:
        print("変更なし")


if __name__ == "__main__":
    main()
