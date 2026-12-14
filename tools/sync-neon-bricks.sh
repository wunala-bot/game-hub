#!/usr/bin/env bash
# 把 ../neon-bricks 的网页版（web/，和微信版跑同一份 minigame/game.js）打包后复制到 neon-bricks/（只放压缩产物，不放源码）。
# 网页版按浏览器语言显示中文或英文，首页左上角可以切换；?lang=en / ?lang=zh 可以直接指定。
# 用法：bash tools/sync-neon-bricks.sh   然后提交并 push，GitHub Pages 会自动更新。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${NEON_BRICKS_DIR:-$ROOT/../neon-bricks}"
OUT="$ROOT/neon-bricks"
bash "$SRC/scripts/build-web.sh"
[ -s "$SRC/web/dist/game.js" ] || { echo "网页版打包失败：没有 web/dist/game.js" >&2; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT"
cp -R "$SRC/web/dist/." "$OUT/"
echo "已同步霓虹街机砖块 $(cd "$SRC" && git rev-parse --short HEAD) 到 neon-bricks/"
