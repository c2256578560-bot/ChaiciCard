# 拆词Card

拆开一包，逐张认识五个单词。每张卡都有插画、释义、例句和构词或搭配提示。

[打开拆词Card](https://c2256578560-bot.github.io/ChaiciCard/) · [观看 21 秒宣传片](https://c2256578560-bot.github.io/ChaiciCard/watch/) · [下载手机版 MP4](docs/watch/card.mp4)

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
