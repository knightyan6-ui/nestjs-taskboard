# NestJS 实战学习计划（Nest 12 · 2026-11）

> 目标：**9 周后，你能独立从零交付一个带鉴权、测试、文档、部署的 REST API；既能读写 SQL、看懂执行计划，也能在 Nest 里把它们组织成可维护的模块。**

这份计划不是"教程清单"，而是一个**围绕单一项目持续迭代**的练习回路：每周只引入一层新概念，然后立刻用它重构上周的代码。九周结束时，你手里不是一个玩具 demo，而是一个有 9 次重构记录的真实项目。

---

## 1. 你的起点（已经准备好）

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 构建 | `pnpm build` | ✅ 通过 |
| 单元测试 | `pnpm test` | ✅ 1 passed（Vitest） |
| 静态检查 | `pnpm lint` | ✅ 0 warnings（oxlint） |
| 启动 | `pnpm start:dev` | ✅ `GET /` → `Hello World!` |
| 数据库 | `D:\pgsql\pg-status.cmd` | ✅ PostgreSQL 18.7 运行中 |

所以第 0 周不用折腾环境，直接从读代码开始。

---

## 2. 环境（本机实测）

| 工具 | 版本 / 状态 | 说明 |
| --- | --- | --- |
| Node.js | **v24.22.3**（LTS Krypton） | ✅ 已从 22.20.0 升级；旧版保留在 `D:\nodejs-22.20.0`，确认没问题后可删 |
| npm | 11.19.1 | ✅ 随 Node 升级 |
| pnpm | 10.13.1 | ✅ 全局包在 `%APPDATA%\npm`，升级 Node 不受影响 |
| **PostgreSQL** | **18.7** | ✅ 已装到 `D:\pgsql`，登录 Windows 时自动启动 |
| Docker | 未安装 | 可选。第 9 周部署时才可能需要；本地开发和测试用不到 |
| Git | 2.39.2 | ✅ |

### 数据库（第 3 周开始用）

| 项目 | 值 |
| --- | --- |
| 连接串 | `postgresql://taskboard:taskboard@localhost:5432/taskboard` |
| 应用账号 | `taskboard` / `taskboard` |
| 超级用户 | `postgres` / `postgres` |
| 数据库 | `taskboard`（开发）、`taskboard_test`（第 7 周 e2e） |

```powershell
D:\pgsql\pg-start.cmd     # 启动（开机已自动启动，一般不用手动跑）
D:\pgsql\pg-stop.cmd      # 停止
D:\pgsql\pg-status.cmd    # 看状态

# 新开的终端里（psql 已加入 PATH）：
$env:PGPASSWORD = 'taskboard'
psql -h 127.0.0.1 -U taskboard -d taskboard
```

细节（日志、时区、为什么用 UTC）都在 [04-PostgreSQL-基础.md](04-PostgreSQL-基础.md) 第 1 节。

> ⚠️ 这是本地开发的弱口令，只监听 `127.0.0.1`。不要复制到任何公网环境。

---

## 3. 三档节奏，按你的真实时间选

| 每周投入 | 周期 | 怎么取舍 |
| --- | --- | --- |
| **11 小时**（推荐） | **9 周** | 完整主线，含 SQL、测试与部署 |
| 6 小时 | 15 周 | 每周只做"必做"任务；SQL 周和测试周各拆成两周 |
| 20 小时 | 6 周 | 合并第 1+2 周、第 8+9 周；跳过选修 |

**不要按"每天学一点"来排。** Nest 和 SQL 的知识密度集中在"动手改一整个模块"的那两三个小时里，碎片时间更适合读文档和复盘。

---

## 4. 每周固定节奏（四拍）

| 阶段 | 占比 | 做什么 |
| --- | --- | --- |
| 读 | 30% | 只读官方文档对应章节，**先看目录，带着问题读** |
| 写 | 50% | 完成本周任务清单，允许写出丑代码 |
| 验 | 15% | 跑验收清单，把命令输出贴进笔记 |
| 复盘 | 5% | 写 5 行：学会了什么 / 卡在哪 / 下周要补什么 |

---

## 5. 五条原则

1. **先跑通，再读源码。** 一个概念没有"删掉它就坏掉"的体验之前，不要去看 `@nestjs/core` 的实现。
2. **每周一次重构。** 本周新学的概念，必须用来改造上周的代码——这是唯一能让你记住它的方式。
3. **SQL 先于 ORM。** 写不出 SQL 就看不懂 ORM 报错，也调不动慢查询。
4. **只记"为什么"，不背 API。** 装饰器名字可以查，`为什么 Controller 不能写业务` 查不到。
5. **所有代码进 Git。** 每周至少 5 个 commit，message 写"为什么"，不写"改了什么"。

---

## 6. 文件导航

| 文件 | 内容 | 什么时候看 |
| --- | --- | --- |
| [01-路线图.md](01-路线图.md) | 第 0–9 周逐周任务、验收、坑、阅读清单 | 每周开始前 |
| [02-任务看板-需求与API.md](02-任务看板-需求与API.md) | 项目的角色、数据模型、API 契约、错误码 | 第 1 周定接口时；之后每周对照 |
| [03-进度与验收清单.md](03-进度与验收清单.md) | 可勾选的清单、复盘模板、卡住怎么办 | 每周结束 |
| [04-PostgreSQL-基础.md](04-PostgreSQL-基础.md) | SQL 教材：psql、建表、12 道练习、索引与 EXPLAIN、事务 | 第 3 周；第 4 周随时回来查 |
| `taskboard/` | 已生成的 Nest 12 项目（你的练习场） | 现在 |

---

## 7. 今天就能开始的 30 分钟

环境已经全部就绪，直接开始第 0 周：

1. 跑起来：

   ```powershell
   cd D:\Nestjs\taskboard
   pnpm start:dev
   ```

   浏览器打开 <http://localhost:3000>，看到 `Hello World!`。

2. 打开这 4 个文件，各读一遍（5 分钟）：

   | 文件 | 你要回答的问题 |
   | --- | --- |
   | `src/main.ts` | `NestFactory.create()` 之后，应用"活"在哪一行？ |
   | `src/app.module.ts` | 这个文件除了 `@Module()` 还声明了什么？ |
   | `src/app.controller.ts` | `@Get()` 装饰的方法名会出现在 URL 里吗？ |
   | `src/app.service.ts` | 为什么 `@Injectable()` 是空装饰器？ |

3. 顺手摸一下数据库（10 分钟）：

   ```powershell
   $env:PGPASSWORD = 'taskboard'
   psql -h 127.0.0.1 -U taskboard -d taskboard -c "select version();"
   ```

4. 建立 Git 仓库并提交第一版（10 分钟）——**在 `D:\Nestjs` 下初始化**，这样计划文档和代码在同一个仓库里（`taskboard/.gitignore` 已配好）：

   ```powershell
   cd D:\Nestjs
   git init
   git add -A
   git commit -m "chore: 基线版本，官方脚手架 + 学习计划"
   ```

5. 打开 [01-路线图.md](01-路线图.md) 的「第 0 周」，开始。

---

## 8. 版本基线（写于 2026-11-20）

| 组件 | 版本 | 说明 |
| --- | --- | --- |
| NestJS / CLI | 12.5.1 / 12.0.13 | 当前主线，运行时要求 Node ≥ 20 |
| TypeScript | 6.x | 脚手架已带 |
| 测试 | Vitest 4 | **不是 Jest**（Nest 12 起默认） |
| 静态检查 | oxlint 1.x | **不是 ESLint** |
| 模块系统 | ESM only | 相对导入必须带 `.js`，没有 `__dirname` |
| 校验 | Zod 4 + `StandardSchemaValidationPipe` | 内置，无需 class-validator |
| 认证 / 授权 | `@nestjs/authentication` / `@nestjs/authorization` | 官方包，**当前是 0.x 版本**，务必在 `package.json` 锁死版本 |
| 数据库 | PostgreSQL 18.7 + Drizzle ORM | `@nestjs/drizzle` 也在 0.0.x，计划里改为自己手写 provider（顺带把第 2、4 周学了） |

> ⚠️ 认证/授权这两个包还是 `0.x`，API 可能小改。学习没问题，但请把版本写死（`pnpm add @nestjs/authentication@0.1.6`），并对照官方文档当前版本。

---

## 9. 十个环境坑（先收藏）

1. **数据库没在跑**：`D:\pgsql\pg-status.cmd` 一看就知道；没跑就 `pg-start.cmd`。
2. **`psql` 提示找不到**：PATH 改动只对**新开的终端**生效，重开一个终端。
3. **密码认证失败**：`PGPASSWORD` 只对当前会话有效；连接串里的账号是 `taskboard`，不是 `postgres`。
4. **端口占用**：5432 被占（另一个 PG 实例？）或 3000 被占就换端口：`$env:PORT=3001`。
5. **`pnpm` 拦截构建脚本**：pnpm 10 默认不跑依赖的 install 脚本；遇到原生模块报错用 `pnpm approve-builds`。
6. **ESM 忘了 `.js`**：`import { AppModule } from './app.module'` 在 Nest 12 会报模块找不到，必须写 `./app.module.js`。
7. **路径大小写**：Windows 不区分大小写，Linux/Docker 区分。`Tasks/` 和 `tasks/` 在容器里会炸。
8. **`.env` 没生效**：`ConfigModule.forRoot()` 负责加载；用 `node dist/main.js` 直接跑时不会自动读 `.env`。
9. **全局装 CLI 导致版本冲突**：一律用 `pnpm exec nest ...` 或 `pnpm dlx @nestjs/cli@12 ...`，别 `npm i -g`。
10. **别急着删 `D:\nodejs-22.20.0`**：万一 Node 24 有兼容问题，把它改名回 `D:\nodejs` 就能回滚（PATH 不用动）。
