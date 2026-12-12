# CFLS 微信小程序用户端（B 端）

基于 uni-app（Vite）+ Vue 3 + TypeScript 的微信小程序公开用户端。首页按「学校公众号」方式组织：一条全站已发布内容的图文流，按发布时间倒序排列，首屏 1 次请求，触底分页；25 项学校与课程栏目、学生会专区、新闻列表与详情、内容详情（含受控内容块渲染）、搜索与分类筛选、联系我们则作为二级入口保留，并包含仅在非生产环境开放的合成测试咨询流程。

## 目录与依赖隔离

根目录 `pnpm-workspace.yaml` 显式排除 `!apps/miniapp`，小程序在 `apps/miniapp/` 内维护独立的 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`。这样可确保：

- 仓库根目录 `pnpm install --frozen-lockfile`、`pnpm build` 及 `infra/Dockerfile.api` 构建不受 uni-app / DCloud 依赖链影响；
- 小程序可独立管理安全 `overrides` 与依赖审计。

## 环境要求

- Node.js 22+
- pnpm 11.25.0（通过 `packageManager` 字段锁定）

## 页面清单

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `pages/home/index` | 公众号式单列图文流：全部已发布内容按发布时间倒序；首屏 1 次请求，下拉刷新、触底分页；栏目浏览降为二级入口 |
| 栏目 | `pages/catalog/index` | 25 项栏目 + 学生会入口；搜索入口 |
| 新闻列表/详情 | `pages/news/list`、`pages/news/detail` | 分类筛选、搜索入口、分页、404/空态 |
| 内容列表/详情 | `pages/content/list`、`pages/content/detail` | 按 type/category 展示已发布内容；详情支持候选内容块，含 `schedule` 块时显示月历视图与「添加到日历」 |
| 搜索 | `pages/search/index` | 客户端检索（服务端搜索接口未提供，见「已知限制」） |
| 学生会专区 | `pages/student-union/index` | 简介/动态/通知/招新四个分段，各自空态 |
| 联系我们 | `pages/contact/index` | 已发布正文 + 渠道占位（未确认数据不可点击） |
| 测试咨询 | `pages/inquiry/index` | **仅测试/暂存构建**，生产构建物理移除；支持 `?kind=visit` 预填 |

### 首页信息架构（家长端）

- **第一层是内容，不是目录**：打开首页直接进入全部已发布内容的图文流，首条作为重点文章，其余按时间倒序排列；不再要求家长先理解「新闻在哪个栏目」。
- **只有一个首屏请求**：`src/lib/feed.ts` 中的 `homeRequestBudget = 1`、`feedPageSize = 20`。原来的 7 个分区块请求与 8 宫格入口已从首页移除。
- **触底分页与独立状态**：加载中骨架、整页错误/重试、空态、分页失败/重试和「已经到底了」各自独立；下拉刷新回到第一页。
- **栏目向下沉一级**：「按栏目浏览」按钮进入原有 25 项栏目页，课程、招生/咨询入口保留在内容流之后，避免抢首屏。
- **详情页是正文阅读**：显示账号名、类型/栏目标签、摘要与发布时间，不展示无来源的假封面图；微信端提示可通过右上角转发。
- **内容真实边界不变**：图文流只显示服务端 `published` 内容；合成数据继续标注「测试环境·合成数据」，不把演示数据包装成学校正式发布。

## 环境变量

参考 `.env.example`（切勿提交真实 `.env` 文件）：

| 变量 | 说明 | 默认值 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | 后端 API 根地址（local / staging，不写死生产） | `development` 模式默认 `http://127.0.0.1:3000` |
| `VITE_API_MODE` | `api` 使用真实后端；仅 `development` 模式下可设为 `mock` | `api` |
| `VITE_INQUIRY_ENABLED` | 仅非生产模式为 `true` 时编译并展示测试咨询入口；生产构建无论是否设置均物理移除咨询页 | `false` |

## 常用命令

以下均在 `apps/miniapp` 目录执行：

```bash
pnpm install --frozen-lockfile
pnpm generate:contract   # 从 ../../packages/contracts/openapi.yaml 生成 src/api/generated.ts
pnpm lint                # oxlint
pnpm typecheck           # vue-tsc --noEmit
pnpm test                # Vitest 单元测试（9 个文件 / 116 条）
pnpm test:integration   # 真实 API 集成测试（需 CFLS_B_API_URL 与 CFLS_B_SEED_FILE）
```

### 微信端构建与校验

```bash
# 生产构建（物理移除测试咨询页，即使传入 VITE_INQUIRY_ENABLED=true）
VITE_API_BASE_URL=https://example.invalid VITE_INQUIRY_ENABLED=true pnpm build:mp-weixin
node tools/check-build.mjs

# 测试环境构建（包含测试咨询页，用于对接本地/staging 后端）
UNI_OUTPUT_DIR="$PWD/dist/staging/mp-weixin" \
VITE_API_BASE_URL=http://127.0.0.1:3000 \
VITE_INQUIRY_ENABLED=true \
pnpm build:staging
node tools/check-build.mjs dist/staging/mp-weixin --inquiry
```

`tools/check-build.mjs` 会校验：页面集合（生产 9 页 / 测试 10 页）、每页 js/json/wxml 齐全、不使用
`page-container` 同名组件、tabBar 页面与图标存在、生产包首页与内容列表不含测试咨询/预约参观入口、
测试包咨询页存在、主包总字节数 ≤1.5MB。

## 一键回归与 H5 适配巡检

```bash
# 根 + 小程序 + 双构建 + 真实 API 集成，按顺序执行并逐条打印命令与退出码
CFLS_B_API_URL=http://127.0.0.1:3000 \
CFLS_B_SEED_FILE=/tmp/cfls-b-seed.json \
CFLS_B_ORIGIN=http://127.0.0.1:5174 \
node tools/verify-baseline.mjs            # 可加 --no-install / --skip-integration / --continue

# H5 适配巡检：页面 × 视口 × 场景（正常 / 长标题 / 无图 / 空数据 / 错误态），零依赖 CDP
CFLS_B_SEED_FILE=/tmp/cfls-b-seed.json node tools/h5-audit.mjs --start-dev
```

- `tools/verify-baseline.mjs`：缺少 `CFLS_B_API_URL` / `CFLS_B_SEED_FILE` 时明确 FAIL，不会静默跳过集成测试。
- `tools/h5-audit.mjs`：需要可启动的系统 Chrome/Edge（`--chrome` 或 `CHROME_PATH`）；输出 `docs/evidence/h5-<日期>/`
  下的 JSON 与逐条截图，并采集首页业务请求数（BX-601）。脚本已改为校验公众号式图文流：首页断言账号名与
  全站第一条已发布内容，请求预算为 1。Windows 上部分 Edge 启动器会提前退出，可加 `--cdp-port 9223`
  改用固定调试端口轮询。2026-12-15 的旧证据只对应旧版 7 请求门户首页；本轮结果见
  `docs/evidence/h5-parent-feed/`。**它只产出 H5 证据，不覆盖微信端、真机与系统最大字体。**

## H5 本地演示（仅开发/演示，不等于微信验收）

H5 固定使用 **5174** 端口（`strictPort`），避免与管理后台的 5173 冲突。H5 只用于本地开发与演示，
**不能替代微信开发者工具或真机验收**。

启动顺序：

1. 在仓库根目录安装依赖并启动合成后端（PostgreSQL 或本地兼容数据库 + `pnpm migrate` + `pnpm seed:local`），
   确保 `CORS_ORIGIN` 允许 `http://127.0.0.1:5174`、`INQUIRY_ENABLED=true`；
2. 在 `apps/miniapp` 执行：

```bash
VITE_API_BASE_URL=http://127.0.0.1:3000 \
VITE_INQUIRY_ENABLED=true \
pnpm dev:h5
```

3. 打开 `http://127.0.0.1:5174`，逐页走查首页、栏目、新闻、详情、搜索、学生会、联系我们与测试咨询。

接口来源请以 `apps/miniapp/.env.example` 为准，不通过关闭/绕过 CORS 或切换纯 mock 来宣称联调成功。

## B × A 真实后端集成测试

在启动 PostgreSQL 并于仓库根目录完成 `pnpm migrate`、`pnpm seed:local > /tmp/cfls-seed.json` 与启动 `apps/api` 后：

```bash
CFLS_B_API_URL=http://127.0.0.1:3000 \
CFLS_B_SEED_FILE=/tmp/cfls-seed.json \
CFLS_B_ORIGIN=http://127.0.0.1:5174 \
pnpm test:integration
```

覆盖：BX-303～305（审核发布/下架可见性）、BX-403/BX-405（幂等重放仅一条）、E04（无效分页）、
BX-103（不存在内容 404 + requestId）、BX-204/BX-302（分类筛选与分页）、WP-03（真实 API 正文中的
候选内容块可解析为类型化块并安全降级）。

第二个 `describe` 在真实 API 上覆盖 BX-302 真实翻页（发布 21 条合成新闻后触底加载、去重、末页结束、
下拉刷新回到第一页）、WP-02 客户端检索（标题/摘要命中、仅正文不命中、`all` 只扫各类型第一页）与
BX-104 限流。BX-104 为 **opt-in**：加 `CFLS_B_EXPECT_RATE_LIMIT=1` 才会真实打到 429 并断言文案与
「POST 不自动重试」，CI 默认不启用。集成套件内每个角色只登录一次（登录接口按 IP 与用户名各限流
5 次/分钟），且发布批次需要 `RATE_LIMIT_API=600`（CI 已配置）。

GitHub Actions（`.github/workflows/miniapp-ci.yml`）已自动启动 PostgreSQL 16 与 `apps/api` 执行该集成测试。

## 微信开发者工具导入步骤

1. 先按仓库根目录 README 启动本地后端与合成种子数据（默认监听 `http://127.0.0.1:3000`，确保 `INQUIRY_ENABLED=true`）。
2. 运行上方 `pnpm build:staging` 生成 `apps/miniapp/dist/staging/mp-weixin`（或 `pnpm dev:mp-weixin` 生成 `dist/dev/mp-weixin`）。
3. 打开微信开发者工具 → **导入项目** → 选择 `apps/miniapp/dist/staging/mp-weixin`（或 `dist/dev/mp-weixin`）。
4. AppID 使用 IDE 创建项目时的 **测试号**（自动分配，如 `wxfa82394d1b862974`）。不要用 `touristappid` 导入：
   CLI/项目配置会以 `CLI_INVALID_APPID` 拒绝游客 AppID（2026-12-10 实测）。
5. 本地联调必须关闭域名校验：**详情 → 本地设置 → 勾选「不校验合法域名…」**。若通过 CLI/自动化打开，
   还需把 `project.private.config.json` 的 `setting.urlCheck` 置为 `false`，否则 `wx.request` 报
   `url not in domain list`。
6. 在模拟器内按首页、栏目、新闻列表/详情、搜索、内容详情、学生会、联系我们、测试咨询顺序走查。
7. 2026-12-10 已用测试号 + miniprogram-automator 完成模拟器走查与 390px 横向溢出实测，记录见
   [`docs/evidence/wechat-devtools/wechat-devtools-report-20261210.md`](docs/evidence/wechat-devtools/wechat-devtools-report-20261210.md)。

## 受控内容块

重点栏目（发展历程、申请流程、常见问题、师资、校长致辞、课程体系、升学去向、校园设施、社团、学费等）
的呈现依赖受控内容块渲染器：段落、小标题、时间轴、折叠问答、图片组、表格、日程。客户端不使用
`rich-text`/`v-html`，未知块与非法结构安全降级。当前协议为 **B 端候选 v1，等待 A 的正式
OpenAPI 内容块 schema**，细节见 [`docs/内容块渲染协议-候选v1.md`](docs/内容块渲染协议-候选v1.md)。

## 已知限制与阻塞（截至 2026-12-15）

| 项 | 状态 | 说明 |
| --- | --- | --- |
| 服务端搜索/筛选参数 | **阻塞（等待 A 契约 v3）** | 当前为客户端检索：只能检索已加载的 8 类已发布内容（标题/摘要），最多 3 页/类型，可能 partial/truncated；不宣称真实服务端搜索完成 |
| 校历 | **部分完成（等待 A 日程接口）** | 月历视图与「添加到手机日历」（失败降级复制）已实现并有单测；真实日程数据未接入，无数据时不显示假日程 |
| 活动与报名 | **阻塞（等待 A 活动接口）** | 首页活动区块显示「接口尚未接入」；不实现假报名，不采集真实报名信息 |
| 正式内容块 schema | **阻塞（等待 A 契约 v3）** | 现按候选协议渲染；A 发布后需对齐并重新生成类型 |
| 学生会 动态/通知/招新 category | **待 A 确认** | 页面按真实接口请求，空时显示空态；不伪造内容 |
| 联系我们渠道数据 | **待学校确认** | 地址/电话/坐标/公众号均未确认，页面不渲染可点击拨号或导航 |
| 微信开发者工具走查 | **部分完成（模拟器已走查）** | 2026-12-10 晚使用测试号 + miniprogram-automator 完成 10 页走查、404/空态/搜索态截图与 390px 横向溢出实测（`docs/evidence/wechat-devtools/`）；375px / 系统最大字体 / 原生分享面板 / `wx.addPhoneCalendar` 真机路径仍未验证 |
| H5 适配巡检 | 本轮公众号式首页已完成（375 / 390） | `docs/evidence/h5-parent-feed/cfls-h5-audit.json`：正常场景 11 页 × 2 视口共 22 条全部通过、无页面级横向溢出，首页业务请求数 = 1，且已留存截图。2026-12-15 的 42 条旧记录对应 7 请求门户首页，不再作为首页结论。H5 结果不能替代微信端验收 |
| 状态矩阵单元测试 | 已完成 | `test/stateMatrix.test.ts`（19 条）覆盖列表/详情/首页分区块/联系页/咨询的加载、空、404、5xx、分页失败与重试语义 |
| 真机验证（iOS/Android） | **未执行** | 缺测试号/体验版/设备 |
| 原生 PostgreSQL 16 CI | **未在本地执行** | 本地用 PGlite（Postgres 16 兼容）跑集成测试；真实 PG16 CI 需推送权限，当前 GitHub 认证不可用 |
| 依赖审计 | 2 条 dev-only high | 见下方说明，未虚报为零告警 |

## 依赖审计说明

已在 `apps/miniapp/package.json` 与 `apps/miniapp/pnpm-workspace.yaml` 中升级 `vitest` 并通过 `overrides` 修复 `tinypool`、`adm-zip`、`ws`、`jpeg-js`、`postcss`、`source-map-js`、`@intlify/*`、`path-to-regexp`、`body-parser` 的全部严重/高危传递依赖告警（`critical` 降至 0，`high` 降至 2）。

剩余 2 条 `high` 均仅影响开发期/构建工具链，不进入微信小程序构建产物（已检索 `dist/build/mp-weixin` 确认零引用）：

- `vite <=6.4.3`：`@dcloudio/vite-plugin-uni` 绑定 Vite 5.x，告警仅影响 Windows 开发期 dev server 的 `launch-editor`；
- `@vue/server-renderer <3.5.42`：`@dcloudio/uni-cli-shared` 锁定 Vue 3.4 工具链，告警仅影响 Vue SSR，本项目不做 SSR。
