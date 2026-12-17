#!/usr/bin/env bash
# Day 1 git practice. Builds a throwaway repo and goes through:
#   1. conflict between two branches, resolved by hand
#   2. merge vs rebase (what the history looks like)
#   3. 10 commits with a bug in #6, found with git bisect run
#   4. reset --hard "by mistake", then recover with reflog
#   5. stash, revert, cherry-pick
#
# Usage: bash git-practice/git-lab.sh <empty-folder>
# The output of my run is in git-practice/lab-output.txt
set -euo pipefail

LAB=${1:?give a folder that does not exist yet}
if [ -e "$LAB" ]; then
  echo "$LAB already exists, pick a new folder" >&2
  exit 1
fi
mkdir -p "$LAB" && cd "$LAB"

step() { printf '\n========== %s ==========\n' "$*"; }
run() { printf '$ %s\n' "$*"; "$@"; }

git init -q -b main
git config commit.gpgsign false
git config core.autocrlf false # keep LF, no warnings on Windows
git config merge.conflictstyle merge # plain <<< === >>> markers

# ---------------------------------------------------------------- 1. conflict
step "1. conflict: two branches change the same line"
printf 'const DELIVERY_FEE = 60;\n' > fees.js
git add fees.js && git commit -qm "Add delivery fee"

git switch -qc dhaka-fee
printf 'const DELIVERY_FEE = 50; // inside Dhaka\n' > fees.js
git commit -qam "Lower fee inside Dhaka"

git switch -q main
printf 'const DELIVERY_FEE = 80;\n' > fees.js
git commit -qam "Raise delivery fee"

run git merge dhaka-fee || true
run cat fees.js
# keep main's new price but also the comment from the branch
printf 'const DELIVERY_FEE = 80; // same price inside and outside Dhaka for now\n' > fees.js
run node -e "require('./fees.js'); console.log('fees.js parses')"
git add fees.js
run git commit -qm "Merge dhaka-fee, keep the new fee"
run git log --oneline --graph --all

# ---------------------------------------------------------- 2. merge vs rebase
step "2. merge vs rebase"
git switch -qc feature-merge
printf 'export const TAX = 0.05;\n' > tax.js && git add tax.js && git commit -qm "Add tax rate"
git switch -q main
printf '# shop\n' > README.md && git add README.md && git commit -qm "Add readme"
git switch -qc feature-rebase feature-merge
git switch -q main

git merge -q --no-edit feature-merge
echo "after merge (keeps both lines of history + a merge commit):"
run git log --oneline --graph -5

git reset -q --hard HEAD~1 # undo the merge to try rebase instead
git switch -q feature-rebase
run git rebase main
git switch -q main && git merge -q --ff-only feature-rebase
echo "after rebase + fast-forward (straight line, the tax commit got a new hash):"
run git log --oneline --graph -5

# ------------------------------------------------------------------ 3. bisect
step "3. ten commits, bug hidden in #6, find it with bisect"
cat > price.js <<'JS'
// total in taka for a cart: [{ price, qty }]
function total(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}
module.exports = { total };
JS
cat > check.js <<'JS'
const { total } = require('./price.js');
const cart = [{ price: 100, qty: 2 }, { price: 50, qty: 1 }];
const got = total(cart);
if (got !== 250) {
  console.log(`expected 250, got ${got}`);
  process.exit(1);
}
JS
git add price.js check.js && git commit -qm "commit 1: cart total"
FIRST=$(git rev-parse HEAD)

for n in 2 3 4 5 6 7 8 9 10; do
  if [ "$n" = 6 ]; then
    # the bug: qty is ignored when someone "simplified" the reducer
    sed -i 's/sum + item.price \* item.qty/sum + item.price/' price.js
    git commit -qam "commit 6: simplify reducer"
  else
    printf '// note %s\n' "$n" >> price.js
    git commit -qam "commit $n: small change"
  fi
done
run git log --oneline -10
run node check.js || true

run git bisect start HEAD "$FIRST"
run git bisect run node check.js
run git bisect reset

# ------------------------------------------------------------- 4. reflog
step "4. reset --hard by mistake, recover with reflog"
run git log --oneline -3
run git reset --hard HEAD~3
run git log --oneline -3
echo "three commits are gone from the log, but reflog still knows them:"
run git reflog -5
run git reset --hard 'HEAD@{1}'
run git log --oneline -3

# ------------------------------------------------- 5. stash, revert, cherry-pick
step "5a. stash: park unfinished work"
printf '// half-done discount code\n' >> price.js
run git status --short
run git stash push -m "discount wip"
run git status --short
run git stash list
run git stash pop
run git status --short
git checkout -q -- price.js

step "5b. revert: undo commit 6 with a new commit (safe on shared history)"
BAD=$(git log --format=%h --grep="commit 6")
run git revert --no-edit "$BAD"
run node check.js
echo "check.js passes again"
run git log --oneline -3

step "5c. cherry-pick: take one commit from another branch"
git switch -qc hotfix
printf 'module.exports.MIN_ORDER = 100;\n' > rules.js && git add rules.js && git commit -qm "Add minimum order rule"
printf '// experiment\n' > experiment.js && git add experiment.js && git commit -qm "Try an experiment"
git switch -q main
run git cherry-pick "$(git log hotfix --format=%h --grep='minimum order')"
run git log --oneline -3
run ls
echo "experiment.js stayed on the hotfix branch"
