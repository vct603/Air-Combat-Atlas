#!/usr/bin/env bash
# Applies .github/rulesets/main-protection.json to the repository (spec §9: protected main,
# no direct pushes, at least one reviewer who is not the author).
#
# Run by a repository admin or Organization owner, after main exists and CI has run once:
#   GH_REPO=owner/name scripts/apply-ruleset.sh
#
# Requires the GitHub CLI (gh) authenticated with admin rights. Nothing in CI runs this.
set -euo pipefail
repo="${GH_REPO:?Set GH_REPO=owner/name}"
file="$(dirname "$0")/../.github/rulesets/main-protection.json"
name="$(jq -r .name "$file")"
existing="$(gh api "repos/$repo/rulesets" --jq ".[] | select(.name == \"$name\") | .id" || true)"
if [ -n "$existing" ]; then
  gh api -X PUT "repos/$repo/rulesets/$existing" --input "$file" >/dev/null
  echo "Updated ruleset \"$name\" ($existing) on $repo"
else
  gh api -X POST "repos/$repo/rulesets" --input "$file" >/dev/null
  echo "Created ruleset \"$name\" on $repo"
fi
