# 用好手头有的

以原生 HTML、CSS 与 JavaScript 构建的静态工具站。首页提供电子衣橱、电子冰箱、隐私打码、去 AI 味和合同排雷五个入口。

## 页面

- `/`：衣橱与冰箱为主的 2 + 3 工具首页
- `/wardrobe/`：本机衣橱、手动穿搭推荐与主动天气查询
- `/fridge/`：食材日期、待买清单和家常菜建议
- `/redact/`：本机文字脱敏与当前页面内存映射还原
- `/clean-text/`：PDF 断行与格式净化、套话和重复句式本地提醒
- `/terms-check/`：本地关键词风险提示与脱敏提问
- `/privacy/`：本地数据、天气请求和隐私说明

## 本地运行

在仓库根目录执行 `python -m http.server 8000`，再打开 `http://localhost:8000/`。本地 IndexedDB 需要浏览器支持；复制和天气网络请求可在 localhost 或 HTTPS 下使用。

## 数据与部署

文字工具只在当前页面内存处理。衣橱与冰箱记录及压缩图片写入浏览器 IndexedDB，可在工具页导出 JSON 备份。衣橱天气仅在用户主动点击后向 Open-Meteo 请求城市坐标或天气数据。

Cloudflare Pages 可直接把仓库根目录作为输出目录，构建命令留空。`robots.txt` 和 `sitemap.xml` 已配置为 `https://xqtalento.com`；`ads.txt` 留有 AdSense 发布者信息占位注释。
