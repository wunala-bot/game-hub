#!/usr/bin/env bash
# 把调色光原型（../proto-lab/color-light，纯 HTML + JS，无构建）复制到 color-light/。
# 用法：bash tools/sync-color-light.sh   然后提交并 push，GitHub Pages 会自动更新。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${COLOR_LIGHT_DIR:-$ROOT/../proto-lab/color-light}"
OUT="$ROOT/color-light"
[ -s "$SRC/index.html" ] && [ -s "$SRC/logic.js" ] || { echo "找不到调色光原型：$SRC" >&2; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT"
cp "$SRC/index.html" "$SRC/logic.js" "$OUT/"
echo "已同步调色光到 color-light/"
