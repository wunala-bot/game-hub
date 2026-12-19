# 小游戏合集

线上地址：https://wunala-bot.github.io/game-hub/

| 游戏 | 网页版 | 来源 |
| --- | --- | --- |
| 霓虹街机砖块 | `neon-bricks/`（本仓库内） | `../neon-bricks` 的 `web/`（中英双语），用脚本打包 |
| 分身打工人 | https://wunala-bot.github.io/jintian-bu-jiaban-web/ | `../tiktok-mini-game` 里 `npm run deploy:web` |
| 散场接驾 | https://wunala-bot.github.io/sanchang-jiejia-web/ | `../sanchang-jiejia` 里 `npm run deploy:web` |
| 光线大师（原名调色光，暂名） | `color-light/`（本仓库内） | `../color-light`（Vite + TS），用脚本打包 |

## 更新霓虹街机砖块

```bash
bash tools/sync-neon-bricks.sh
git add -A && git commit -m "同步霓虹街机砖块" && git push
```

脚本调用 `../neon-bricks/scripts/build-web.sh`，把网页版入口和 `minigame/*.js` 合并压缩成 `neon-bricks/game.js`，并复制音效和音乐；源码仓库保持私有。网页版按浏览器语言显示中文或英文，首页左上角可切换，`?lang=en` 可直接指定英文。

## 更新光线大师（调色光）

```bash
bash tools/sync-color-light.sh
git add -A && git commit -m "同步光线大师" && git push
```

脚本先在 `../color-light` 跑测试和 `npm run build:web`，再把 `dist/` 整个复制过来。`?level=N` 直接进第 N 关（跳过首页）。网页版按浏览器语言显示中文或英文，设置里可切换，`?lang=en` 可直接指定英文。封面 `covers/color-light.jpg` 是第 42 关 `?level=42&cover` 的截图（390×780 竖屏、2 倍像素）。

分身打工人、散场接驾各自发布，合集页只放链接，不用改这里。

## 加新游戏

在 `index.html` 里复制一个 `<li>` 卡片，改链接、标题、简介和 `--accent` 颜色；封面放进 `covers/`（780×1560 竖图，卡片显示上半部分）。
