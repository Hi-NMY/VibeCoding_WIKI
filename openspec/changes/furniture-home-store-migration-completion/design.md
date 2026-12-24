# Design

## Context

动机见 `proposal.md`，行为契约见 `specs/furniture-home-store-demo/spec.md`。当前 `prd` 已包含家具用户端、管理端、项目 manifest、共享 mock runtime 和基础测试，但这些实现来自一个没有 OpenSpec 产物、没有 PR 记录的迁移提交。仓库 `.gitignore` 还忽略了整个 `openspec/`，使后续 change 同样无法进入 Git。

本次不是第二次搬运源码。设计以当前 `prd` 为基线，把已合并实现视为待审计对象：先建立版本化 OpenSpec，再逐项用单元、契约、构建和真实浏览器结果证明或修复它。

## Goals / Non-Goals

**Goals:**

- 让栖居家居迁移范围、任务、验收和风险进入 Git，可由 strict validation 与发布 SHA 追溯。
- 保留现有 9 个项目的发布基线，只对 `furniture-home-store` 及其测试、证据和通用门禁负责。
- 复用仓库已有 workspace、共享 mock runtime、iframe 协议和 Playwright 基础设施，只在真实失败处做最小修复。
- 以可重复的自动测试和真实浏览器证据覆盖开发/静态、双端、双视口。

**Non-Goals:**

- 不重写已可用的家具页面视觉，不引入新的设计系统、动效库或后端服务。
- 不修改只读源项目，不把 mock 支付、履约、退款或存储包装成真实服务。
- 不删除或重建旧分支、旧工作区、会话或其他项目测试证据，不触碰 `main`。
- 不归档本次 change，除非 owner 在本轮明确另行要求。

## Decisions

### 从当前 `prd` 建立可审计基线

当前工作树最初停在项目迁移前的旧内容提交；旧远端迁移分支的真实实现已合并进 `test/prd`。继续在该旧树重做会制造两套实现并增加覆盖风险，因此把本工作分支快进到 `origin/prd`，保留历史提交与旧分支，再创建新的完成性 change。

替代方案是从 `origin/main` 重新拷贝：会重复已在发布分支接受的 4.3 万行迁移，且无法保护后续已合入的其他项目，因此拒绝。

### 将 OpenSpec 目录纳入版本控制

移除 `.gitignore` 中的 `openspec/` 规则，保留 `.agents/` 与 `.oil-ui/` 的本地忽略。新 change 使用 `spec-driven` schema，提交 proposal、单能力 delta spec、design、tasks；主 spec 只在归档同步时生成，本轮保持 change 活跃。

替代方案是把 OpenSpec 继续留在本机：无法满足“完整产物可核验”，且跨电脑/会话不可恢复，因此拒绝。

### 以现有集中配置作为唯一发布事实

`apps/portfolio/src/data/projects.js` 继续是项目元数据与预览发布状态的唯一来源。只核验 `furniture-home-store` 的 slug、标题、简介、日期、框架、功能、分类、支持端、双端入口、reset 能力、截图和主题；回归测试比较完整项目清单，防止误改其他记录。

替代方案是给家具项目另建配置文件：会形成两份事实并破坏现有过滤、详情、初始壳与构建收集，因此拒绝。

### 复用共享 runtime，保持端与项目边界

家具两端继续各自拥有 `src/mock/data.js` 与 `src/mock/handlers.js`，共享包只负责 `fetch` 拦截、持久化、重置桥和 ready 协议。用户端与管理端必须分别安装，各自使用 `vibe-coding-wiki:furniture-home-store:<side>:...` storage key，避免同一 iframe origin 上互相覆盖。

测试同时覆盖 handler 路径完整性、认证失败与刷新、领域修改与约束。reset 单元测试先证明只看当前键；浏览器测试再证明 reset 后重新登录看到 seed，并用其他项目与作品集 decoy key 证明未做全量 `clear()`。

替代方案是把家具 seed 放入共享包：会把项目数据扩散到跨项目依赖，并扩大每次构建的耦合，因此拒绝。

### 保持 iframe 协议不由项目特例改写

预览宿主继续使用同源 iframe、无 `allow-popups`、唯一 `previewRequest` 和版本化消息。演示继续以 `2560x1440` 逻辑画布发送 ready，宿主只对 16:9 舞台做等比适配；全屏目标只能是舞台。站内导航必须使用 hash 路由，任何 `_blank`、`window.open` 或真实 `/api` 都视为迁移缺陷。

替代方案是为家具项目放宽 sandbox：会改变全部项目的安全边界，也不是修复站内跳转的正确方式，因此拒绝。

### 双模式与动效按同一验收矩阵执行

先安装锁定依赖并构建共享 runtime、作品集与全部 demo。开发模式通过根 `npm run dev` 启动，静态模式使用最新 `npm run build:all` 的 `dist`。两种模式均执行既有的家具 Playwright helper，覆盖 `2560x1440` 与 `390x844`，并记录失败请求、4xx/5xx、console/page error、popup、跨源 `/api`、iframe 几何、全屏目标、路由和 reset 顺序。

动效不只看最终截图：对家具首页、弹层/抽屉、筛选与 iframe 预览运行 `oil-motion-effect` 的 `motion_check.mjs --audit`，按需要录制 10× 逐帧接触表并亲眼看图。自动检查发现真实问题时才改代码；报告保存到 `.oil-ui/furniture-home-store-migration-completion/`。

替代方案是只依赖静态 HTTP 200 或历史截图：不能证明资源、交互、首帧和重置状态真实，因此拒绝。

### 证据与发布以同一提交闭环

完成 change 后形成单个清晰提交并推送 change 分支，再按 `change -> test -> prd` 顺序无重写合并与推送。发布后核对远端三支链路的提交关系、`main` 未变化、工作区无发布改动。若产物和测试均通过且无需改业务代码，本次提交只包含 OpenSpec、忽略规则、针对性回归或文档修正，不制造无关代码改动。

替代方案是直接修改 `prd`：绕过 `test` 验证和可回滚提交，与 playbook 冲突，因此拒绝。

## Risks / Trade-offs

- **已有迁移实现可能掩盖需求缺口** → 以源项目说明、manifest、测试与真实浏览器交叉核验，不把“已有文件”当作完成证明。
- **完整 `npm test` 耗时长且包含其他项目** → 先跑家具定向测试快速定位，再跑完整测试作为发布门禁；其他项目失败会如实报告，不擅自修改无关项目。
- **浏览器依赖、端口或长驻进程造成假失败** → 使用仓库专用测试端口和静态服务器，启动前核对实际返回的是 demo 入口；不占用或停止现有 `10011` 服务。
- **文件和测试全绿但视觉仍有闪屏** → 保留 motion audit 与逐帧证据，并用看图工具检查，不只记录动画存在。
- **已有远端旧分支与发布分支历史交错** → 不删除旧分支、不重写历史，用独立新提交和 PR 记录本轮可审计完成链路。

## Migration Plan

1. 在不改业务代码的前提下完成 proposal、delta spec、design、tasks 与 strict validation。
2. 按 tasks 对当前实现逐项审计；只修复被测试或源项目核对证明的缺陷，并立即勾选任务。
3. 安装锁定依赖，完成家具定向单元/契约测试、开发/静态浏览器矩阵、完整 `npm test` 与真实视觉/动效证据。
4. 提交并推送 change 分支，创建 PR；合并到 `test` 后核验远端 SHA，再合并到 `prd`，最后确认生产公开 URL、`test/prd` 关系及 `main` 未移动。

回滚策略：优先通过 Git revert 本轮发布提交或 Cloudflare 上一成功部署恢复；不重置、不 force push。新提交若只补 OpenSpec，可与已有家具实现独立回退，不影响其他项目代码。
