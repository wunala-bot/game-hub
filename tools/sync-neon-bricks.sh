#!/usr/bin/env bash
# 把 ../neon-bricks 的浏览器试玩版打包到 neon-bricks/ 目录（JS 合并压缩，不放源码）。
# 用法：bash tools/sync-neon-bricks.sh   然后提交并 push，GitHub Pages 会自动更新。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="${NEON_BRICKS_DIR:-$ROOT/../neon-bricks}"
OUT="$ROOT/neon-bricks"
ESBUILD="${ESBUILD:-$ROOT/../tiktok-mini-game/node_modules/.bin/esbuild}"
[ -x "$ESBUILD" ] || ESBUILD="npx --yes esbuild"
rm -rf "$OUT"; mkdir -p "$OUT/assets"
cp -R "$SRC/minigame/assets/." "$OUT/assets/"
cat "$SRC"/minigame/{levels,engine,renderer,audio}.js | $ESBUILD --minify --log-level=warning > "$OUT/game.js"
sed -e 's#<script src="../minigame/levels.js"></script><script src="../minigame/engine.js"></script><script src="../minigame/renderer.js"></script><script src="../minigame/audio.js"></script>#<script src="./game.js"></script>#' \
    -e "s#'../minigame/assets/#'./assets/#g" \
    -e 's#开发预览#网页试玩 · <a href="../" style="color:\#8ff1d4">返回合集</a>#' \
    "$SRC/preview/index.html" > "$OUT/index.html"
grep -q 'src="./game.js"' "$OUT/index.html" || { echo "preview/index.html 的脚本引用变了，替换失败" >&2; exit 1; }
if grep -q '\.\./minigame' "$OUT/index.html"; then echo "还有没替换的 ../minigame 路径" >&2; exit 1; fi
echo "已同步霓虹街机砖块 $(cd "$SRC" && git rev-parse --short HEAD) 到 neon-bricks/"
