# 拆词Card · 单词塔

拆包扩充词库，选元素出战，答词打怪。保留原有图鉴、卡包和学习中心，首页直接进入单词塔。

[开始玩](https://c2256578560-bot.github.io/ChaiciCard/) · [观看 30 秒竖屏实机宣传片（60 帧）](https://c2256578560-bot.github.io/ChaiciCard/watch/)

[<img src="docs/watch/cover.jpg" width="240" alt="单词塔宣传片封面">](https://c2256578560-bot.github.io/ChaiciCard/watch/)

## 从拆包到登塔

- **拆包**：横向拉动卡包顶端封条。聚焦卡包后按 Enter 或空格也能打开。每包 5 张，每日 50 个免费包。首次抽英语混合普通包会得到一组适合入门造句的词。指定语种和元素后，优先抽该范围内的错词；其他卡按复习间隔加权随机。每个词都有项目自制的离线 SVG 助记插画，部分为手工设计场景，其余按释义和词形生成。
- **战斗**：选择 1–3 种元素，已收藏词会按元素和复习间隔随机出战，不需要（也不能）锁定具体单词。答对词义才发动各词的攻防技能和独有词形特性。连续打出词性相近的单词可发动联合技，同主题或特定语义关系的不同词可触发共鸣。观察下回合的敌人意图，选择路线、精英战与战后奖励。
- **奥义**：用本层出战的英语词和限定辅助词组句。有效的句子才会造成伤害，更长且结构更复杂的有效句子有加成。这是离线句型规则，不是开放式作文评分。法语、西语、日语词卡仍可正常战斗。
- **补给**：打怪、收集和拼写赚金币，购买道具或永久强化元素，同元素的所有词共享强化。原单词强化投入一次性退还；旧远征可照常完成。炫卡包保底至少 1 张 SR 或 SSR；普通加购包和炫包合计每日限买 50 包，库存可留到次日。
- **学习**：听读音、刷错词、订目标。发音依赖浏览器和系统的语音服务。

网站无需登录。同一网址、同一浏览器继续使用原有收藏和学习进度；换设备或清除网站数据不会自动同步。

## 运行和测试

`python3 -m http.server 3000 --directory docs` 后访问 <http://localhost:3000/>。网站是原生 HTML、CSS 和 JavaScript。生产 GitHub Pages 使用 `gh-pages` 分支根目录，需与 `main/docs` 同步。

运行规则测试：`node --test tests/*.cjs`。浏览器验收需 Python Playwright、Chromium，执行 `python3 tests/tower-smoke.py`；元素包优先级可用 `python3 tests/tower-element-packs.py` 验证。

## 宣传片

制作代码在 [promo/tower](promo/tower/)，手机播放版在 [docs/watch](docs/watch/)。预告画面采自实际网页；插画、敌人造型和配乐为本项目原创。

## 数据来源

英语四级词频数据改编自 [yiyisheh/CET4-vocabulary](https://github.com/yiyisheh/CET4-vocabulary)，保留[原始许可声明](docs/data-license.txt)。
