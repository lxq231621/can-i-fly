# Can I Fly

简体中文静态版机场行李规则速查，可直接作为 Cloudflare Pages 静态站点发布。

## 文件

- `index.html`：主页面、SEO 元信息、说明、FAQ 和 FAQPage JSON-LD
- `styles.css`、`app.js`：响应式样式和航线/物品规则交互，无第三方运行时依赖
- `favicon.svg`：站点图标
- `robots.txt`、`sitemap.xml`、`ads.txt`：搜索引擎及广告预留文件

## 域名与上线

- Canonical、Open Graph、robots.txt 与 sitemap.xml 已使用 `https://xqtalento.com/`。
- 取得 AdSense 审核后，按后台给出的准确发布商行更新 `ads.txt`；不要直接使用示例行。
- 规则内容是旅行前的初步参考，不是航空公司危险品运输审批。地区、机场或航司规则变更时，及时复核来源并更新页面日期。

## 本地预览

直接打开 `index.html` 即可预览；也可在本目录用任意静态 HTTP 服务启动。构建输出目录就是本项目根目录。

## Cloudflare Pages

将本目录推送到 GitHub 后，在 Cloudflare Pages 选择该仓库，Framework preset 选 `None`，Build command 留空，Build output directory 设为仓库根目录（`.`）。绑定 `xqtalento.com` 时为根域名启用 HTTPS。

## 规则来源

- 台湾：交通部法规检索页面
- 日本：国土交通省旅客行李危险物品指引及 2026-04-24 充电宝规则
- 美国：TSA What Can I Bring 与 FAA PackSafe
- 欧盟：European Commission Aviation Security - Information for Air Travellers
- 英国：GOV.UK Hand luggage restrictions

页面核对日期标为 2026-12-17。具体机场、航空公司、转机地和现场检查可能追加更严要求；变更规则时请同步更新日期和来源。
