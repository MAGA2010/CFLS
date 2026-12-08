# CFLS 微信小程序用户端（B 端）

基于 uni-app（Vite）+ Vue 3 + TypeScript 的微信小程序公开用户端，覆盖 25 项学校与课程栏目、学生会、新闻列表与详情、联系页以及仅在非生产环境开放的合成测试咨询流程。

## 目录与依赖隔离

根目录 `pnpm-workspace.yaml` 显式排除 `!apps/miniapp`，小程序在 `apps/miniapp/` 内维护独立的 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`。这样可确保：

- 仓库根目录 `pnpm install --frozen-lockfile`、`pnpm build` 及 `infra/Dockerfile.api` 构建不受 uni-app / DCloud 依赖链影响；
- 小程序可独立管理安全 `overrides` 与依赖审计。

## 环境要求

- Node.js 22+
- pnpm 11.25.0（通过 `packageManager` 字段锁定）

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
pnpm test                # Vitest 单元测试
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

### B × A 真实后端集成测试

在启动 PostgreSQL 并于仓库根目录完成 `pnpm migrate`、`pnpm seed:local > /tmp/cfls-seed.json` 与启动 `apps/api` 后：

```bash
CFLS_B_API_URL=http://127.0.0.1:3000 \
CFLS_B_SEED_FILE=/tmp/cfls-seed.json \
CFLS_B_ORIGIN=http://127.0.0.1:5173 \
pnpm test:integration
```

GitHub Actions（`.github/workflows/miniapp-ci.yml`）已自动启动 PostgreSQL 16 与 `apps/api` 执行该集成测试。

## 微信开发者工具导入步骤

1. 先按仓库根目录 README 启动本地后端与合成种子数据（默认监听 `http://127.0.0.1:3000`，确保 `INQUIRY_ENABLED=true`）。
2. 运行上方 `pnpm build:staging` 生成 `apps/miniapp/dist/staging/mp-weixin`（或 `pnpm dev:mp-weixin` 生成 `dist/dev/mp-weixin`）。
3. 打开微信开发者工具 → **导入项目** → 选择 `apps/miniapp/dist/staging/mp-weixin`（或 `dist/dev/mp-weixin`）。
4. AppID 可直接使用测试号或游客模式（`touristappid`，模拟器联调无需正式 AppID）。
5. 仅在本地联调阶段，点击右上角 **详情 → 本地设置 → 勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」**。
6. 在模拟器内按首页、栏目、新闻列表/详情、测试咨询表单顺序走查。

## 依赖审计说明

已在 `apps/miniapp/package.json` 与 `apps/miniapp/pnpm-workspace.yaml` 中升级 `vitest` 并通过 `overrides` 修复 `tinypool`、`adm-zip`、`ws`、`jpeg-js`、`postcss`、`source-map-js`、`@intlify/*`、`path-to-regexp`、`body-parser` 的全部严重/高危传递依赖告警（`critical` 降至 0，`high` 降至 2）。

剩余 2 条 `high` 均仅影响开发期/构建工具链，不进入微信小程序构建产物（已检索 `dist/build/mp-weixin` 确认零引用）：

- `vite <=6.4.3`：`@dcloudio/vite-plugin-uni` 绑定 Vite 5.x，告警仅影响 Windows 开发期 dev server 的 `launch-editor`；
- `@vue/server-renderer <3.5.42`：`@dcloudio/uni-cli-shared` 锁定 Vue 3.4 工具链，告警仅影响 Vue SSR，本项目不做 SSR。
