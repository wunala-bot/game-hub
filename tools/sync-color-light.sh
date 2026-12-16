#!/usr/bin/env bash
# 把调色光正式项目（../color-light，Vite + TS）打成网页版，复制到 color-light/。
# 用法：bash tools/sync-color-light.sh   然后提交并 push，GitHub Pages 会自动更新。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${COLOR_LIGHT_DIR:-$ROOT/../color-light}"
OUT="$ROOT/color-light"
[ -s "$SRC/package.json" ] || { echo "找不到调色光项目：$SRC" >&2; exit 1; }
(cd "$SRC" && npm test --silent >/dev/null && npm run build:web --silent)
[ -s "$SRC/dist/index.html" ] || { echo "打包失败：没有 $SRC/dist/index.html" >&2; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT"
cp -R "$SRC/dist/." "$OUT/"
REV="$(cd "$SRC" && git rev-parse --short HEAD)"
(cd "$SRC" && git diff --quiet HEAD && [ -z "$(git ls-files --others --exclude-standard)" ]) || REV="$REV+未提交改动"
echo "已同步调色光（$REV）到 color-light/"
