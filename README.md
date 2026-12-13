# 拆词Card

拆开一包，逐张认识五个单词。每张卡都有插画、释义、例句和构词或搭配提示。

[打开拆词Card](https://c2256578560-bot.github.io/ChaiciCard/) · [观看 21 秒宣传片](https://c2256578560-bot.github.io/ChaiciCard/watch/) 

[<img src="docs/watch/cover.jpg" width="240" alt="拆词Card 宣传片封面">](https://c2256578560-bot.github.io/ChaiciCard/watch/)

## 学习方式

- 每日免费 50 包，每包 5 张。英语四级卡按词库考频排名分为 N、R、SR、SSR 四档。
- 逐张翻卡，听发音，换插画。到期复习词会混入新词包。
- 在学习中心设置计划，做拼写复习，查看错词本。收集金币可解锁皮肤和其他语种的入门卡包。

网站无需登录。学习记录和金币保存在当前浏览器的本地存储中，换设备、换域名或清除网站数据后不会自动同步。发音依赖系统语音服务。

## 本地运行

在仓库根目录执行 `python3 -m http.server 3000 --directory docs`，然后访问 <http://localhost:3000/>。网站使用原生 HTML、CSS 和 JavaScript，无需构建。GitHub Pages 从 `gh-pages` 分支的根目录发布。更新 main 分支的 docs 目录后，需将该目录的内容同步到 gh-pages 分支根目录。

## 宣传片

[Remotion 工程与导出说明](promo/README.md)包含配乐生成脚本、插画和镜头代码。手机播放版存放在 [docs/watch](docs/watch/)。

## 数据来源

英语四级词频数据改编自 [yiyisheh/CET4-vocabulary](https://github.com/yiyisheh/CET4-vocabulary)，保留[原始许可声明](docs/data-license.txt)。

## 撕包与词卡试炼（测试分支）

- 把手指或鼠标放在卡包顶边的封条上，向右拖。只点一下不会消耗卡包。键盘用户可聚焦卡包，按 Enter 或空格。
- 每个词条由本项目离线绘制 SVG，不从图库加载。重点词、日语、西语和法语套组包含额外手工设计的场景，其余词条是依释义和词形生成的助记图；这不等于整库逐张手绘。
- 拆到五张卡后，在顶部点「打怪」。用已拥有的词卡答题发动攻击、防御或回复。看敌人的下一步行动，分配能量，打完三场试炼。对战不会扣除卡包，也不会改动原有的收藏和金币。
- 本版本沿用原有浏览器本地存档；GitHub Pages 的线上发布分支未在本次改动范围内。

本地运行：`python3 -m http.server 3000 --directory docs`，浏览器访问 `http://localhost:3000/`。
测试：`node --test tests/battle-core.cjs`；浏览器检查需 Python Playwright 与 Chromium，执行 `python3 tests/smoke.py .`、`python3 tests/coverage.py .`。
