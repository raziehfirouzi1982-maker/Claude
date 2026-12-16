#!/usr/bin/env bash
# نصب همهٔ اسکیل‌های شخصی برای Claude Code و Codex روی همین کامپیوتر.
# اجرا از ریشهٔ ریپو:  bash _backup/install-skills.sh
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)/skills"
for DEST in "$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.codex/skills"; do
  mkdir -p "$DEST"
  for d in "$SRC"/*/; do
    name="$(basename "$d")"
    rm -rf "${DEST:?}/$name"
    cp -r "$d" "$DEST/$name"
  done
  echo "installed $(ls -d "$SRC"/*/ | wc -l) skills -> $DEST"
done
