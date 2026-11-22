# 小游戏合集

线上地址：https://wunala-bot.github.io/game-hub/

| 游戏 | 网页版 | 来源 |
| --- | --- | --- |
| 霓虹街机砖块 | `neon-bricks/`（本仓库内） | `../neon-bricks` 的 `preview/index.html`，用脚本打包 |
| 分身打工人 | https://wunala-bot.github.io/jintian-bu-jiaban-web/ | `../tiktok-mini-game` 里 `npm run deploy:web` |
| 散场接驾 | https://wunala-bot.github.io/sanchang-jiejia-web/ | `../sanchang-jiejia` 里 `npm run deploy:web` |

## 更新霓虹街机砖块

```bash
bash tools/sync-neon-bricks.sh
git add -A && git commit -m "同步霓虹街机砖块" && git push
```

脚本把 `levels / engine / renderer / audio` 四个 JS 合并压缩成 `neon-bricks/game.js`，并复制图片和音效；源码仓库保持私有。

另外两个游戏各自发布，合集页只放链接，不用改这里。

## 加新游戏

在 `index.html` 里复制一个 `<li>` 卡片，改链接、标题、简介和 `--accent` 颜色；封面放进 `covers/`（780×1560 竖图，卡片显示上半部分）。
