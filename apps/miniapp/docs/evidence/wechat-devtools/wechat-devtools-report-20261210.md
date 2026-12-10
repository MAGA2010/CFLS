# 微信开发者工具验收记录（2026-12-10）

> 本记录来自 **微信开发者工具模拟器 + miniprogram-automator** 的实际运行，不是 H5 截图替代。
> 环境为本地合成 API + 测试号；**不代表真机、正式 AppID、备案、审核或上线结论**。

## 1. 环境与版本

| 项 | 值 |
|---|---|
| 操作系统 | macOS 26.6.2 (Apple M5, arm64) |
| 微信开发者工具 | 2.02.2611301（官方 darwin_arm64 dmg，Electron 36.6.0） |
| 安装路径 | `/Applications/wechatwebdevtools.app` |
| AppID | `wxfa82394d1b862974`（IDE「测试号」自动分配） |
| 基础库 | 2.32.3 |
| 模拟机型/系统 | iPhone 12/13 (Pro)，iOS 10.0.1，微信 8.0.5，windowWidth=390，pixelRatio=3 |
| 被测构建 | `apps/miniapp/dist/staging/mp-weixin`（staging 模式，`VITE_INQUIRY_ENABLED=true`） |
| 被测数据 | 本地合成 API `http://127.0.0.1:3000`（PGlite、`published` 数据、合成种子） |
| 自动化 | miniprogram-automator 0.13.0，`cli auto --auto-port 9420` |
| 项目目录 | `/Users/marg/WeChatProjects/miniprogram-1`（`miniprogramRoot: miniprogram/`） |

## 2. 复现步骤

```bash
# 1) 构建 staging 并放入开发者工具项目
cd apps/miniapp
UNI_OUTPUT_DIR="$PWD/dist/staging/mp-weixin" VITE_API_BASE_URL=http://127.0.0.1:3000 \
VITE_INQUIRY_ENABLED=true pnpm build:staging
rsync -a --exclude project.config.json dist/staging/mp-weixin/ /Users/marg/WeChatProjects/miniprogram-1/miniprogram/

# 2) 启动 IDE 并在项目上开启自动化（需已登录 IDE 并启用 CLI 服务端口）
/Applications/wechatwebdevtools.app/Contents/MacOS/cli auto \
  --project /Users/marg/WeChatProjects/miniprogram-1 --auto-port 9420 --trust-project

# 3) 使用 automator 驱动（本地临时安装 miniprogram-automator；未加入仓库依赖）
#    const miniProgram = await automator.connect({ wsEndpoint: 'ws://127.0.0.1:9420' })
#    await miniProgram.reLaunch('/pages/home/index')
#    await miniProgram.screenshot({ path: 'xx.png' })
```

本地调试必须把 `project.config.json` / `project.private.config.json` 的 `setting.urlCheck` 置为
`false`，否则 `wx.request` 会报 `url not in domain list`（域名校验与后端无关）。

## 3. 页面与状态走查结果

截图见同目录 `01-home.png` … `15-union-tab0.png`。

| # | 页面 | 结果 | 证据 |
|---:|---|---|---|
| 1 | 首页 | 7 个区块全部渲染，通知条/最新新闻为真实合成已发布数据；宫格 8 入口 | `01-home.png` |
| 2 | 栏目 | 25 项栏目与学生会入口完整列出 | `02-catalog.png` |
| 3 | 新闻列表 | 3 条合成新闻，底部「没有更多了」 | `03-news-list.png` |
| 4 | 新闻详情 | 标题/时间/占位封面/正文，含「合成示例」标识 | `04-news-detail.png` |
| 5 | 校历列表 | 分类筛选条 + 校历内容 | `05-content-list-calendar.png` |
| 6 | 校历详情（内容块） | 小标题/段落/日程块/月历视图完整渲染 | `06-content-detail-calendar.png` |
| 7 | 详情 404 | 「内容不存在或已下架」+ requestId + 返回按钮 | `07-detail-404.png` |
| 8 | 学生会 | 4 分段（简介/动态/通知/招新）独立切换、独立空态 | `08-`, `14-union-tab1..3.png` |
| 9 | 联系我们 | 未确认信息显示「待学校确认」，无可点击拨号/导航/客服 | `09-contact.png` |
| 10 | 测试咨询 | `?kind=visit` 预选「参观」，测试环境提示，生产构建物理移除 | `10-inquiry-visit.png` |
| 11 | 搜索（有结果） | 输入「合成」→ 找到 11 条相关内容 | `11-search-results.png` |
| 12 | 搜索（清除） | 清空输入回到初始提示 | `12-search-cleared.png` |
| 13 | 搜索（无结果） | 仅一条搜索态空提示（去重后） | `13-search-empty.png` |

### 横向溢出实测

用 CDP 在模拟器渲染层读取 `documentElement.scrollWidth` 并扫描越界元素，验证 9 条路由：

- 所有路由 `docScrollWidth == innerWidth == 390`，**无页面级横向溢出**；
- 唯一越界 rect 来自 `scroll-view` 内的筛选 chips（预期可横滑）与首页 hero 内部装饰元素（被 hero 容器裁剪）；
- 明细见 `overflow-390.json`。

## 4. 本轮在微信运行时发现并修复的缺陷

1. **学生会分段全部堆叠显示**：`v-show` 在 mp-weixin 编译为 `<view hidden="...">`，而页面 scoped 样式
   `.segment { display: flex }` 覆盖了平台 `hidden` 的 `display:none`，导致 4 个分段与未加载骨架同时可见。
   修复：改为 `<template v-for>` + 内层 `v-if`；修复后在模拟器验证每个 tab 仅 1 个 `.segment` 可见、0 个骨架。
2. **搜索无结果文案重复**：`EmptyState`（「暂无内容」）与搜索专属提示同时展示。修复：移除重复的
   `EmptyState`，仅保留带关键词的搜索提示；验证 `.empty-state` 数量为 0、`.search-empty-hint` 为 1。

## 5. 包体与请求

- staging 构建：10 页，**213212 bytes**（< 1.5MB 目标；含测试咨询页）。
- 生产构建（`VITE_API_BASE_URL=https://example.invalid VITE_INQUIRY_ENABLED=true`）：
  9 页，**199838 bytes**，`tools/check-build.mjs` 断言 inquiry 页面物理移除。
- 首页业务请求：7 次（通知条、最新新闻、5 个栏目区块），与设计一致。

## 6. 未验证 / 阻塞

- **真机**：无体验版/设备，未执行；不动用模拟器结果冒充真机。
- **375px 宽度与系统最大字体**：开发者工具当前固定 iPhone 12/13（390×762），未切换设备型号；
  375px 以 H5 自测证据为准（`docs/evidence/h5-20261210/`），微信运行时待真机/后续补测。
- **分享菜单、返回栈直达**：本轮未走查（自动化 API 不覆盖微信原生分享面板）。
- **添加到手机日历**：`wx.addPhoneCalendar` 真机路径未执行；H5 仅验证了失败降级文案。
- **正式 AppID/备案/审核/隐私**：不在本轮范围。
