#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git -C "$(dirname "${BASH_SOURCE[0]}")/.." rev-parse --show-toplevel)"
cd "$repo_root"

# Avoid overlapping runs if a push takes longer than the ten-minute interval.
exec 9>"$repo_root/.git/auto-commit-push.lock"
flock -n 9 || exit 0

branch="$(git branch --show-current)"
if [[ -z "$branch" ]]; then
  echo "No current branch; skipping automatic commit and push."
  exit 1
fi

git add -A
if git diff --cached --quiet; then
  echo "No changes to commit."
  exit 0
fi

git commit -m "Auto-save workspace changes"
git push origin "$branch"
