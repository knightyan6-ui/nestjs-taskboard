# 实战项目：TaskBoard 团队任务看板

> 这是你 9 周里唯一要做的项目。每周加一层能力，**不要提前实现后面的需求**。
> 需求按周分组（里程碑），跟着 [01-路线图.md](01-路线图.md) 走即可。

---

## 1. 一句话

一个小团队用的任务看板：建项目 → 邀请成员 → 建任务 → 拖到不同状态 → 评论，权限精细到"这条任务你是不是创建者"。

**为什么选它**：它同时需要多租户（项目）、角色（owner/member/viewer）、记录级权限（只能改自己的）、排序（看板拖拽）、和活动流——这四样正好覆盖 Nest 的核心能力，而且不会像"电商"那样被支付、库存等无关复杂度拖住。

---

## 2. 角色与权限

**全局角色**（`users.roles`）：`user`、`admin`。

**项目内角色**（`project_members.role`）：

| 动作 | 游客 | viewer | member | owner | admin |
| --- | --- | --- | --- | --- | --- |
| 看项目与任务 | ❌ | ✅ | ✅ | ✅ | ✅ |
| 建/改/移动任务 | ❌ | ❌ | ✅ | ✅ | ✅ |
| 删任务 | ❌ | ❌ | 仅自己创建的 | ✅ | ✅ |
| 评论 | ❌ | ❌ | ✅ | ✅ | ✅ |
| 删评论 | ❌ | ❌ | 仅自己的 | ✅ | ✅ |
| 改项目信息 / 管成员 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 删项目 | ❌ | ❌ | ❌ | ✅ | ✅ |

> 规则要写成 [01-路线图.md](01-路线图.md) 第 6 周的 `@Policy()` 类，而不是散落的 `if`。

---

## 3. 数据模型

用 Drizzle 的 `pgTable` 表达（字段名用 snake_case，TypeScript 里用 camelCase，Drizzle 的第二个参数做映射）。

### users

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid PK | `defaultRandom()` |
| email | text **unique** | 存取前统一 `trim().toLowerCase()` |
| name | text | |
| password_hash | text | **只在 repository 内部流转，永不返回给客户端** |
| email_verified | boolean | 默认 `false` |
| roles | text[] | 默认 `['user']` |
| created_at / updated_at | timestamptz | |

### projects

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid PK | |
| key | text unique | 短代号，如 `TASK`，用于展示 `TASK-12` |
| name / description | text | description 可空 |
| owner_id | uuid → users.id | |
| archived_at | timestamptz null | 归档 |
| deleted_at | timestamptz null | 软删除 |
| created_at / updated_at | timestamptz | |

### project_members

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| project_id | uuid → projects.id | 复合主键 |
| user_id | uuid → users.id | 复合主键 |
| role | enum(`owner`,`member`,`viewer`) | |
| joined_at | timestamptz | |

### tasks

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid PK | |
| project_id | uuid → projects.id | 建索引 `(project_id, status, position)` |
| title | text | ≤ 120 字符 |
| description | text null | ≤ 2000 |
| status | enum(`todo`,`doing`,`review`,`done`) | 默认 `todo` |
| priority | enum(`low`,`medium`,`high`,`urgent`) | 默认 `medium` |
| assignee_id | uuid null → users.id | |
| created_by | uuid → users.id | |
| due_date | timestamptz null | |
| position | double precision | 看板内排序，用中点插入法 |
| version | integer | 默认 1，乐观锁（挑战题 3） |
| deleted_at | timestamptz null | 软删除 |
| created_at / updated_at | timestamptz | |

### comments

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid PK | |
| task_id | uuid → tasks.id | 建索引 |
| author_id | uuid → users.id | |
| body | text | ≤ 5000 |
| deleted_at | timestamptz null | |
| created_at / updated_at | timestamptz | |

### activities（挑战题 6）

`id`、`project_id`、`task_id?`、`actor_id`、`type`（`task.created` / `task.moved` / `comment.added`）、`payload jsonb`、`created_at`。

### 认证相关的表

`@nestjs/authentication` **不碰你的用户表**，但它自己的状态（会话、刷新令牌、待验证链接）要落库。你在第 9 周实现 `SessionStore` 时按官方文档建表即可，**不要和 `users` 混在一起设计**。

---

## 4. API 契约

约定：

- 列表统一 `{ "items": [...], "meta": { "page": 1, "limit": 20, "total": 42 } }`
- 时间一律 ISO 8601 UTC：`2026-11-20T07:30:00.000Z`
- 分页：`page` 从 1 开始，`limit` 默认 20、最大 100
- 排序：`sort=-createdAt`（`-` 表示倒序），**只允许白名单字段**
- 软删除：查不到即 404，不暴露"已删除"

### 认证

| 方法 | 路径 | 权限 | 成功 | 说明 |
| --- | --- | --- | --- | --- |
| POST | `/auth/sign-up` | 公开 | 201 | 邮箱唯一，重复 → 409 |
| POST | `/auth/sign-in` | 公开 | 200 | 设置会话 Cookie；限流 5 次/15 分钟 |
| POST | `/auth/sign-out` | 登录 | 204 | |
| GET | `/me` | 登录 | 200 | 返回当前用户（不含 passwordHash） |

### 项目

| 方法 | 路径 | 权限 | 成功 |
| --- | --- | --- | --- |
| GET | `/projects` | 登录 | 200（只返回我参与的） |
| POST | `/projects` | 登录 | 201（创建者自动成为 owner） |
| GET | `/projects/:id` | 成员 | 200 |
| PATCH | `/projects/:id` | owner | 200 |
| DELETE | `/projects/:id` | owner | 204（软删） |
| GET | `/projects/:id/members` | 成员 | 200 |
| POST | `/projects/:id/members` | owner | 201（按 email 邀请已注册用户） |
| PATCH | `/projects/:id/members/:userId` | owner | 200（改角色） |
| DELETE | `/projects/:id/members/:userId` | owner | 204（不能移除最后一个 owner） |

### 任务

| 方法 | 路径 | 权限 | 成功 |
| --- | --- | --- | --- |
| GET | `/projects/:id/tasks` | 成员 | 200（`?status=&assigneeId=&q=&page=&limit=&sort=`） |
| POST | `/projects/:id/tasks` | member+ | 201 |
| GET | `/tasks/:id` | 成员 | 200（含 `canEdit`、`canDelete` 标志） |
| PATCH | `/tasks/:id` | member+ | 200 |
| DELETE | `/tasks/:id` | owner 或创建者 | 204 |
| PATCH | `/tasks/:id/move` | member+ | 200（body：`{ status, beforeTaskId?, afterTaskId? }`） |

### 评论

| 方法 | 路径 | 权限 | 成功 |
| --- | --- | --- | --- |
| GET | `/tasks/:id/comments` | 成员 | 200 |
| POST | `/tasks/:id/comments` | member+ | 201 |
| DELETE | `/comments/:id` | 作者或 owner | 204 |

### 系统

| 方法 | 路径 | 权限 | 成功 |
| --- | --- | --- | --- |
| GET | `/health` | 公开 | 200 / 503 |

---

## 5. 错误码约定

所有错误响应统一结构（第 5 周实现）：

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "参数校验失败",
  "errors": [{ "path": "title", "message": "Too small: expected string to have >=1 characters" }],
  "requestId": "7f3c...",
  "path": "/tasks",
  "timestamp": "2026-11-20T07:30:00.000Z"
}
```

| 状态码 | 场景 | 注意 |
| --- | --- | --- |
| 400 | 参数不合法 | 必须给出字段级 `errors` |
| 401 | 未登录 / 会话过期 | 不要说"账号不存在" |
| 403 | 已登录，但不能操作这条记录 | 响应里不要暴露策略名 |
| 404 | 资源不存在，**或无权知道它存在** | 越权访问他人任务时用 403 还是 404，要统一 |
| 409 | 邮箱已注册、项目 key 冲突 | |
| 429 | 触发限流 | 响应头带 `Retry-After` |
| 500 | 未知错误 | **不返回堆栈**，日志里记 `requestId` |

---

## 6. 非功能要求（每一条都会在第 7–9 周被验收）

1. **性能**：`GET /projects/:id/tasks` 在 1000 条任务下 ≤ 100ms，SQL 不超过 3 条。
2. **安全**：密码用 scrypt 哈希；会话 Cookie 是 `HttpOnly` + `Secure` + `SameSite=Lax`；所有写操作有 CSRF 保护。
3. **可观测**：每条日志带 `requestId`；`/health` 能反映数据库状态。
4. **可部署**：`docker compose up` 一条命令起服务；迁移自动执行。
5. **可验证**：核心权限规则有 e2e 测试；覆盖率 ≥ 70%。

---

## 7. 里程碑（和路线图对齐）

| 周 | 交付物 | 判定标准 |
| --- | --- | --- |
| 1 | 内存版任务 CRUD | 5 个端点可跑，404 正确 |
| 2 | repository 接口 + 配置化 | 换实现不改 Controller；缺环境变量启动失败 |
| 3 | 手写 DDL + SQL 练习 | 12 道练习跑通；能读懂 `EXPLAIN`；会备份恢复 |
| 4 | Drizzle + 迁移 | 空库一键迁移；事务正确；分页有 `total` |
| 5 | 统一校验与错误 | 400 有字段级错误；500 无堆栈；有 requestId |
| 6 | 会话认证 + 策略授权 | 401/403 正确；策略可单测；登录限流生效 |
| 7 | 单测 + e2e + CI | 全绿；改坏规则会红 |
| 8 | `/docs` + `/health` + 结构化日志 | 陌生人能照着 `/docs` 走通 |
| 9 | 镜像 + 部署 + 持久化会话 | 公网可访问；重启数据不丢 |

---

## 8. 挑战题（做完主线再说，每道 2–4 小时）

1. **API 版本化**：`/v1/...`，用 `@nestjs/common` 的 `VersioningType`（[文档](https://docs.nestjs.com/http/versioning)）。
2. **幂等创建**：`POST /tasks` 支持 `Idempotency-Key` 头，重复请求返回同一个任务（`@nestjs/idempotency`）。
3. **乐观锁**：`PATCH /tasks/:id` 带 `version`，冲突返回 409，前端提示"已被他人修改"。
4. **全文搜索**：`q` 参数用 PostgreSQL 的 `tsvector` 或 `pg_trgm`，并对比 `LIKE '%x%'` 的性能。
5. **附件**：任务可传附件，走 `@nestjs/storage`（本地磁盘 + S3 两种 disk）。
6. **活动流**：用 `@nestjs/event-emitter` 记录 `task.moved` 等事件，`GET /projects/:id/activity` 读取；进阶用 `@nestjs/outbox` 保证不丢。
7. **拖拽重排**：`position` 用中点插入；连续插入导致精度耗尽时，写一个重排任务。
8. **CSV 导出**：流式响应（不要一次把所有行读进内存）。
9. **审计**：订阅 `AuthorizationEvents`，把每次拒绝写入日志/表（谁、哪条策略、哪条记录）。
10. **客户端 SDK**：从 `/docs-json` 生成 TypeScript 客户端，用它写一个 20 行的命令行工具建任务。

---

## 9. 建议的验收方式

每周新建一份 `docs/week-N.http`，把本周所有请求写成可重复发送的样例（正常 + 越权 + 非法参数）。这比"点 Postman"更有价值：**下一个人（或三个月后的你）能照着文件把系统验一遍**。
