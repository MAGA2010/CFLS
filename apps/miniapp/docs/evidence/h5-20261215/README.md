# H5 适配巡检证据（2026-12-15）

- 文件：`cfls-h5-audit.json`（42 条记录 = 21 个页面场景 × 375 / 390 两个视口）。
- 覆盖场景：正常、长标题、无图、空数据、错误态（404 / 非 UUID id / 真实网络中断 + 重试恢复）。
- 环境：H5 dev server（`127.0.0.1:5174`，未压缩）+ 本地合成 API（`127.0.0.1:3000`，PGlite）。
- 结论：42 条全部通过，`scrollWidth == innerWidth`，无页面级横向溢出；首页业务请求数 = 7（BX-601）。

## 采集方式（重要）

`tools/h5-audit.mjs`（零依赖 CDP 脚本）**在本机未能执行**：本沙箱拒绝启动任何 Chromium
（`sandbox_extension_issue_file_to_process` / `bootstrap_check_in` 被拒绝），系统 Chrome 与 Playwright 缓存的
Chromium 均无法启动。因此本次证据由会话内置浏览器（Electron FilePanel）采集：

- 宿主页为同源页面（`/static/tabs/home.png`），在其中创建固定宽高（375×844 / 390×844）的 iframe 加载被测路由；
- 测量脚本在 iframe 文档内执行（`innerWidth`、`scrollWidth`、溢出元素、图片加载状态、Resource Timing 请求数）；
- 错误态为**真实网络中断**：先停止本地 API 进程，再加载页面；随后重启 API，用真实鼠标点击「重试」验证恢复。

## 未覆盖 / 需另行验证

- 微信端（375px、系统最大字体、首屏、原生分享、`wx.addPhoneCalendar`）与真机：本轮**未执行**。
- 截图：内置浏览器截图仅对模型可见，无法写入仓库，故本目录**没有 PNG**。
- `devicePixelRatio` 与触摸模拟未受控；H5 字号缩放恒为 1，不能代表微信系统最大字体。
- 首屏时间：本次驱动未暴露 `first-contentful-paint`，仅记录 `domContentLoaded` / `load`，不作为首屏结论。

## 复跑方式

在可正常启动 Chrome 的机器上：

```bash
cd apps/miniapp
CFLS_B_SEED_FILE=/tmp/cfls-b-seed.json node tools/h5-audit.mjs --start-dev
```

该脚本会输出同结构的 JSON 与逐条截图；本次证据的字段与脚本输出保持一致。

## 后续：CDP 实跑证据

负责人已在本机终端实跑 `tools/h5-audit.mjs`，真实 CDP 产物（含截图，仓库收录 13 张代表性子集）在
[`../h5-20261215-cdp/`](../h5-20261215-cdp/)。本目录保留为「沙箱无法启动 Chromium」时的采集记录，两份证据场景一致。

> 注意：脚本默认 `--out docs/evidence/h5-20261215`，复跑会**覆盖**本目录；请显式指定 `--out`。
