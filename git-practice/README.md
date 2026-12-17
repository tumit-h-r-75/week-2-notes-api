# Day 1: Git with a team

[git-lab.sh](git-lab.sh) builds a throwaway repo and runs every exercise below. The output of my run
is in [lab-output.txt](lab-output.txt). To run it yourself:
`bash git-practice/git-lab.sh /some/new/folder`.

## What the lab does

1. **Conflict.** `main` sets the delivery fee to 80 and the `dhaka-fee` branch sets it to 50. Both
   change the same line, so `git merge` stops with `CONFLICT (content)`. I read both sides and wrote
   the line I wanted. I removed the `<<<<<<<` / `=======` / `>>>>>>>` markers, checked that the
   file still runs, and then committed.
2. **Merge vs rebase.** The same branch is joined both ways. Merge keeps both lines of history and
   adds a merge commit. Rebase replays my commit on top of the new `main`, so the history is a
   straight line, but the commit gets a **new hash** (`e48f147` became `c94939e` in my run).
3. **Bisect.** 10 commits. Commit 6 "simplifies" the reducer and drops `* item.qty`.
   `git bisect start HEAD <commit 1>` then `git bisect run node check.js` finds commit 6 in 3 test runs.
   `check.js` exits 1 when the total is wrong; any script that exits non-zero on failure works.
4. **reset --hard by mistake.** `git reset --hard HEAD~3` makes commits 8–10 disappear from `git log`.
   `git reflog` still lists where HEAD was, and `git reset --hard HEAD@{1}` brings them back. Reflog
   is local only and entries expire (90 days by default), but it saves you after a bad reset or rebase.
5. **stash / revert / cherry-pick.**
   - `stash push -m "..."` parks half-done work so I can switch branches. `stash pop` brings it back.
   - `revert <commit 6>` adds a new commit that undoes it. Nothing is rewritten.
   - `cherry-pick` takes only the "minimum order" commit from `hotfix`. The experiment commit stays there.

## Notes

**merge vs rebase.** Rebase gives a cleaner history, but it rewrites commits. Only rebase your own
branch that nobody else has pulled. On `main` or a shared branch, merge.

**How do I undo a commit that is already pushed?** Use `git revert <sha>` and push. It adds a new commit
that does the opposite, so teammates who already pulled are not affected. `reset` + `push --force`
rewrites history that others already have. Their next pull breaks, and someone's work can be lost.
Use `reset` only for local commits that were never pushed.

**reset modes.** `--soft` moves the branch and keeps the changes staged. `--mixed` (the default) keeps
them unstaged. `--hard` throws them away. `--hard` is the only one that loses work. Commits can still
be found with reflog; uncommitted changes cannot.

**Commits.** One change per commit. The subject is in the imperative and short ("Add tag filter to
notes list"). Add a body only when the reason isn't obvious. Many teams use Conventional Commits
(`feat:`, `fix:`, `chore:`), which tools can turn into changelogs. My repos so far don't use them,
so I kept plain subjects to stay consistent.

**PRs.** One purpose per PR, small enough to review properly (a few hundred lines, not thousands).
The description says what changed, why, and how I checked it. For this week:

- 3 small PRs on my week 1 repo, each read through before merging: see the README of this repo.
- The notes API itself was built on feature branches and merged as PRs (see the PR list on GitHub).

**Trunk-based vs git-flow.** Trunk-based: short branches that are merged into `main` daily, which means
fewer big conflicts. Git-flow: long-lived `develop` and `release/*` branches. It is useful when
several versions have to be maintained at once, but it means more merging.
