<div align="center">

# NestJS 学习之路 · TaskBoard

**9 周，一个项目，一套能验收的工程习惯**

![NestJS](https://img.shields.io/badge/NestJS-12.5-E0234E?logo=nestjs&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24.22-5FA04E?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18.7-4169E1?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white)
![Vitest](https://img.shields.io/badge/Test-Vitest%204-6E9F18?logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

</div>

> 📍 **当前进度**：第 2 周 · 依赖注入（巩固中）　|　总目标：9 周 / 约 102 小时

---

## 这是什么

这个仓库同时是三样东西：

| 它是 | 具体是 |
| --- | --- |
| 📚 **一份学习计划** | 9 周路线图，每周一个主题、一份可勾选的验收清单 |
| 🛠️ **一个真实项目** | TaskBoard 团队任务看板 —— NestJS 12 + PostgreSQL 18 + Drizzle |
| 📝 **一份学习记录** | 每周的提交、接口样例、`EXPLAIN` 对比、复盘笔记 |

不是"跟完一个教程就结束"，而是**每周用新学的概念重构上周的代码**。第 9 周结束时，交付的是一个有鉴权、有测试、有文档、能部署的服务。

---

## 学习路线

| 周 | 主题 | 关键产出 | 状态 |
| :--: | --- | --- | :--: |
| 0 | 基线 | 跑通脚手架，讲清 `main → module → controller → service` | ✅ |
| 1 | 控制器与请求生命周期 | 5 个 REST 端点（内存版），404/400 语义正确 | ✅ |
| 2 | 模块与依赖注入 | Repository 接口 + 可替换实现 + 环境变量校验 | 🔄 巩固中 |
| 3 | SQL 与 PostgreSQL | 手写 5 张表 DDL + 12 道 SQL 练习 + 备份恢复 | ⬜ |
| 4 | Drizzle 与数据建模 | 迁移、事务、分页与过滤 | ⬜ |
| 5 | 请求流水线 | Zod 校验、统一错误体、`requestId` 链路 | ⬜ |
| 6 | 身份与权限 | 会话认证 + 策略式授权 + 限流 | ⬜ |
| 7 | 测试 | 单测 + e2e + CI | ⬜ |
| 8 | 文档与可观测 | OpenAPI、健康检查、结构化日志 | ⬜ |
| 9 | 上线 | 镜像、持久化会话、公网部署 | ⬜ |

<details>
<summary><b>为什么第 3 周要单独学 SQL，而不是直接用 ORM？</b></summary>

因为写不出 SQL 就看不懂 ORM 的报错，也调不动慢查询。分页的 `total` 为什么慢、事务为什么没回滚、越权查询查出了别人的数据——这些问题的答案都在 SQL 层。

</details>

---

## 快速开始

```powershell
# 1) 装依赖
cd taskboard
pnpm install

# 2) 起数据库（本机 PostgreSQL 18，已配置开机自启）
D:\pgsql\pg-status.cmd      # 看是否在跑
D:\pgsql\pg-start.cmd       # 没跑就启动

# 3) 跑起来
pnpm start:dev              # http://localhost:3000
pnpm test                   # Vitest 单测
pnpm lint                   # oxlint
```

> 连接串：`postgresql://taskboard:taskboard@localhost:5432/taskboard`
> 本地开发用的弱口令，只监听 `127.0.0.1`，不要用于任何公网环境。

---

## 目录结构

```
.
├── README.md                     # 你在这里
├── 01-路线图.md                   # 9 周逐周任务、验收标准、常见坑
├── 02-任务看板-需求与API.md        # 角色权限、数据模型、API 契约、错误码
├── 03-进度与验收清单.md            # 可勾选清单、复盘模板、卡住怎么办
├── 04-PostgreSQL-基础.md          # SQL 教材：psql、12 道练习、EXPLAIN、事务
├── LICENSE                       # MIT
├── notes/                        # 每周实测结论、卡点记录（week-2.md 已开好）
└── taskboard/                    # NestJS 12 应用（ESM + Vitest + oxlint）
    ├── src/tasks/                # 第 1–2 周的产物：控制器 / 服务 / 仓储接口
    ├── docs/api.http             # 接口请求样例（REST Client 可直接发）
    └── test/                     # e2e 测试
```

---

## 技术栈与选型理由

| 层 | 选择 | 为什么是它 |
| --- | --- | --- |
| 框架 | **NestJS 12** | ESM、官方 `@nestjs/authentication` / `@nestjs/authorization`、内置 Standard Schema 校验 |
| 运行时 | **Node.js 24 LTS** | Nest 12 要求 ≥ 20；24 是当前 LTS |
| 语言 | **TypeScript 6** | 装饰器元数据 + 编译期类型检查（`@Can()` 拼错直接编译失败） |
| 校验 | **Zod 4 + `StandardSchemaValidationPipe`** | 无装饰器、无反射元数据，schema 即类型 |
| 数据库 | **PostgreSQL 18.7** | `uuidv7()`、`timestamptz`、窗口函数、`EXPLAIN` 讲得清 |
| ORM | **Drizzle** | SQL 味最重，生成的语句能和第 3 周手写 DDL 对照 |
| 测试 | **Vitest 4 + supertest** | Nest 12 默认，`vi.fn()` 比 Jest 轻 |
| 静态检查 | **oxlint** | Nest 12 默认，比 ESLint 快一个数量级 |

---

## 文档怎么读

```mermaid
flowchart LR
    A[02 需求与 API] --> B[01 路线图]
    B --> C[04 SQL 教材]
    B --> D[03 验收清单]
    C --> D
```

1. **先看 [02-任务看板-需求与API.md](02-任务看板-需求与API.md)** —— 知道最终要做成什么样。
2. **每周开始前看 [01-路线图.md](01-路线图.md)** 对应那一节 —— 任务、验收、坑、官方文档链接。
3. **第 3 周前通读 [04-PostgreSQL-基础.md](04-PostgreSQL-基础.md)** —— 后面每周都会回来查。
4. **每周结束勾 [03-进度与验收清单.md](03-进度与验收清单.md)** —— 没勾完不许往下一周走。

---

## 每周怎么学

| 阶段 | 占比 | 做什么 |
| :--: | :--: | --- |
| 读 | 30% | 只读官方文档对应章节，带着问题读 |
| 写 | 50% | 完成本周任务，允许写出丑代码 |
| 验 | 15% | 跑验收清单，把输出贴进笔记 |
| 复盘 | 5% | 写 5 行：学会了什么 / 卡在哪 / 下周补什么 |

**40 分钟规则**：一个坑卡超过 40 分钟，写进 `notes/parking-lot.md` 继续往前走。学习最贵的成本不是"没弄懂"，是"停在一处三天没进展"。

---

## 提交规范

```
feat(tasks): 增加按状态过滤
fix(auth): 修正 403 与 404 的边界
refactor(di): 用接口替换内存实现
docs(week3): 记录 EXPLAIN 加索引前后对比
test(policy): 补越权场景的单元测试
```

commit message 写**为什么**，不写"改了什么"——diff 已经说明改了什么。

---

## 接下来

- [ ] 第 2 周巩固：完成 [01-路线图.md](01-路线图.md) 第 2 周的 **8 道巩固练习**（DI 没吃透，第 4、6 周会很疼）
- [ ] 第 3 周：手写 5 张表 DDL → 12 道 SQL 练习 → 备份恢复演练
- [x] 补一个 MIT LICENSE
- [ ] 第 7 周给 `taskboard` 加 GitHub Actions（lint / test / build）

---

## 许可

本项目基于 [MIT License](LICENSE) 开源，欢迎参考学习。

---

<div align="center">
<sub>2026-11 起 · 记录一个后端从入门到能独立交付的过程</sub>
</div>
