# PostgreSQL 基础 · 第 3 周配套教材

> 这一周的目标不是"会用 ORM"，而是**能直接跟数据库对话**：
> 给你一个业务问题，你能写出 SQL、看懂它的执行计划、判断它会不会慢。
> 只有做到这一点，第 4 周用 Drizzle 时才不是照抄。

---

## 1. 本机环境（已装好）

| 项目 | 值 |
| --- | --- |
| 安装目录 | `D:\pgsql`（可执行文件在 `D:\pgsql\bin`） |
| 数据目录 | `D:\pgsql\data` |
| 日志 | `D:\pgsql\log\postgresql-日期.log`（已开启 `logging_collector`；**执行超过 200ms 的语句会自动记录**，第 4 周调优靠它） |
| 版本 | PostgreSQL 18.7（Windows x64，数据页校验已开启） |
| 监听 | `127.0.0.1:5432`（只监听本机，不对外） |
| 服务器时区 | **UTC** |
| 超级用户 | `postgres` / `postgres` |
| 应用账号 | `taskboard` / `taskboard` |
| 数据库 | `taskboard`（开发用）、`taskboard_test`（第 7 周 e2e 用） |
| 连接串 | `postgresql://taskboard:taskboard@localhost:5432/taskboard` |

**启动 / 停止 / 看状态**（三个脚本已经写好）：

```powershell
D:\pgsql\pg-start.cmd     # 启动（已在跑会直接提示）
D:\pgsql\pg-stop.cmd      # 停止
D:\pgsql\pg-status.cmd    # 看是否在跑、PID 是多少
```

已经配置了**登录 Windows 时自动启动**（启动文件夹里的快捷方式）。不想要的话删掉这个文件即可：

```
C:\Users\86183\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup\PostgreSQL 18 (TaskBoard).lnk
```

**连进去**（`psql` 已加入用户 PATH，**新开的终端**里直接可用）：

```powershell
$env:PGPASSWORD = 'taskboard'
psql -h 127.0.0.1 -p 5432 -U taskboard -d taskboard
```

> ⚠️ 这是一套**本地开发**的弱口令配置，只监听本机。永远不要把这份密码和配置带到任何公网环境。

**已经验证过的三件事**（你可以自己再跑一遍）：

```sql
select version();                                    -- PostgreSQL 18.7 on x86_64-windows
select now(), now() at time zone 'Asia/Shanghai';    -- 服务器是 UTC，本地时间是 +08
select uuidv7();                                     -- PG 18 新增，时间有序的 UUID
```

> 因为服务器时区是 UTC，`select now()` 会显示 `+00`。**这不是 bug**，而是正确做法：数据库存绝对时间，展示时再转本地。
> 想按本地时间看：`SET TIME ZONE 'Asia/Shanghai';` 之后再查。



---

## 2. psql 十板斧

`psql` 是 PostgreSQL 自带的命令行客户端。前两周你会一直用它——**不要一上来就装图形工具**，命令行能让你看清每一步发生了什么。

```powershell
# 连接（-h 主机 -p 端口 -U 用户 -d 数据库）
psql -h localhost -p 5432 -U taskboard -d taskboard
```

进去之后：

| 命令 | 作用 |
| --- | --- |
| `\l` | 列出所有数据库 |
| `\dt` | 列出当前库的表 |
| `\d tasks` | 看某张表的字段、索引、约束 |
| `\d+ tasks` | 再多看存储和注释 |
| `\dn` / `\df` | 列出 schema / 函数 |
| `\x` | 切换"纵向显示"，宽表必用 |
| `\timing` | 打开耗时显示，**每次调 SQL 都先开它** |
| `\e` | 用编辑器写一条长 SQL |
| `\i file.sql` | 执行脚本文件 |
| `\q` | 退出 |

密码不想每次输：

```powershell
$env:PGPASSWORD = '你的密码'          # 当前会话有效
# 或写入 %APPDATA%\postgresql\pgpass.conf：localhost:5432:*:taskboard:密码
```

---

## 3. 先建立三个直觉

1. **表存的不是"对象"，是"事实"。** 一行 = 一个事实（"任务 A 属于项目 P"），查询 = 从事实里重新组合出答案。
2. **SQL 是声明式的。** 你只说"我要什么"，优化器决定"怎么算"。所以同一件事有十种写法，性能可能差 100 倍。
3. **索引不是为了"快"，是为了"少读"。** 数据库慢的本质永远是"读了太多不需要的页"。

### SELECT 的真实执行顺序

你写的顺序和数据库执行的顺序**不一样**：

```
FROM / JOIN  →  WHERE  →  GROUP BY  →  HAVING  →  窗口函数  →  SELECT  →  DISTINCT  →  ORDER BY  →  LIMIT
```

这解释了一个新手 90% 会问的问题：

```sql
-- ❌ 报错：column "total" does not exist
SELECT count(*) AS total FROM tasks WHERE total > 5;

-- ✅ 原因：WHERE 在 SELECT 之前执行，那时 total 还没算出来
SELECT count(*) AS total FROM tasks GROUP BY project_id HAVING count(*) > 5;
```

---

## 4. 建表：TaskBoard 的 5 张表

先手写一遍 DDL——第 4 周用 Drizzle 写的 schema，就是这些东西的 TypeScript 版本。

```sql
-- 用户
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text        NOT NULL UNIQUE,
  name           text        NOT NULL,
  password_hash  text        NOT NULL,
  email_verified boolean     NOT NULL DEFAULT false,
  roles          text[]      NOT NULL DEFAULT '{user}',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

-- 项目
CREATE TABLE projects (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text        NOT NULL UNIQUE,          -- 展示用的短代号，如 TASK
  name        text        NOT NULL,
  description text,
  owner_id    uuid        NOT NULL REFERENCES users(id),
  archived_at timestamptz,
  deleted_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- 项目成员（多对多 + 角色）
CREATE TYPE project_role AS ENUM ('owner', 'member', 'viewer');

CREATE TABLE project_members (
  project_id uuid         NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id    uuid         NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  role       project_role NOT NULL DEFAULT 'member',
  joined_at  timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)                 -- 复合主键：一个人在一个项目里只有一条记录
);

-- 任务
CREATE TYPE task_status   AS ENUM ('todo', 'doing', 'review', 'done');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');

CREATE TABLE tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   uuid          NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title        text          NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description  text,
  status       task_status   NOT NULL DEFAULT 'todo',
  priority     task_priority NOT NULL DEFAULT 'medium',
  assignee_id  uuid          REFERENCES users(id),
  created_by   uuid          NOT NULL REFERENCES users(id),
  due_date     timestamptz,
  position     double precision NOT NULL DEFAULT 0,
  version      integer       NOT NULL DEFAULT 1,
  deleted_at   timestamptz,
  created_at   timestamptz   NOT NULL DEFAULT now(),
  updated_at   timestamptz   NOT NULL DEFAULT now()
);

-- 评论
CREATE TABLE comments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id    uuid        NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author_id  uuid        NOT NULL REFERENCES users(id),
  body       text        NOT NULL CHECK (char_length(body) <= 5000),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

### 每个设计选择都要能说出理由

| 选择 | 为什么 |
| --- | --- |
| `uuid` 主键 | 客户端可预生成、不暴露业务量、分布式友好；代价是随机 UUID 插入会打散索引（PG 18 的 `uuidv7()` 可按时间有序，我们装好后验证） |
| `timestamptz` 而不是 `timestamp` | 存 UTC，展示按会话时区；`timestamp` 是"墙上时间"，跨时区必错 |
| `text` 而不是 `varchar(255)` | PG 里两者性能相同，`text` + `CHECK` 更灵活 |
| `double precision` 做 position | 看板拖拽用"取中点"插入，不必重排整列 |
| `version` 列 | 乐观锁，防并发覆盖（见 02 的挑战题 3） |
| 复合主键 `(project_id, user_id)` | 天然去重，且这个索引正好支撑"查某项目的成员" |
| `ON DELETE CASCADE` | 删项目时成员/任务自动清理；但要配合软删除策略想清楚 |
| 软删除 `deleted_at` | 可恢复、可审计；代价是所有查询都要带 `WHERE deleted_at IS NULL`，**唯一索引也要改成部分索引**：`CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL` |

**种子数据**（先跑通查询，后面练 SQL 用它）：

```sql
INSERT INTO users (id, email, name, password_hash) VALUES
  ('11111111-1111-4111-8111-111111111111', 'alice@example.com', 'Alice', 'x'),
  ('22222222-2222-4222-8222-222222222222', 'bob@example.com',   'Bob',   'x'),
  ('33333333-3333-4333-8333-333333333333', 'carol@example.com', 'Carol', 'x');

INSERT INTO projects (id, key, name, owner_id) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'TASK', 'TaskBoard 开发', '11111111-1111-4111-8111-111111111111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'OPS',  '线上运维',      '33333333-3333-4333-8333-333333333333');

INSERT INTO project_members (project_id, user_id, role) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '22222222-2222-4222-8222-222222222222', 'member'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '33333333-3333-4333-8333-333333333333', 'owner');

INSERT INTO tasks (project_id, title, status, priority, assignee_id, created_by, position) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '搭好项目骨架',   'done',  'high',   '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 1),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '实现任务 CRUD',  'doing', 'high',   '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 2),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '接入认证',       'todo',  'urgent', '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 3),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '写 API 文档',    'todo',  'low',    NULL,                                   '22222222-2222-4222-8222-222222222222', 4),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '配置监控告警',   'doing', 'medium', '33333333-3333-4333-8333-333333333333', '33333333-3333-4333-8333-333333333333', 1);
```

---

## 5. 十二道练习（做完再往下看答案）

> 一次只做一题，做完先在 `psql` 里跑，看结果对不对，再对照第 10 节的参考答案。
> 每题都先开 `\timing`。

**Q1 基础**：列出 `TASK` 项目里所有 `todo` 状态的任务，按优先级从高到低、创建时间从新到旧排序。

**Q2 分页**：取第 2 页，每页 2 条（按 `position` 升序）。想一想：如果不写 `ORDER BY`，分页结果会怎样？

**Q3 聚合**：每个项目有多少个未删除的任务？输出 `项目名 + 数量`，只保留数量 ≥ 3 的项目。

**Q4 INNER JOIN**：列出所有任务及其负责人姓名（没有负责人的任务不出现）。

**Q5 LEFT JOIN**：列出所有任务，包括没有负责人的；负责人列显示 `未分配`。说说为什么这里必须用 LEFT JOIN，而不是把条件写在 `WHERE` 里。

**Q6 反连接**：找出"从没被分配过任务"的用户。用两种写法（`NOT IN` / `LEFT JOIN ... IS NULL`），并解释为什么 `NOT IN` 遇到 NULL 会出问题。

**Q7 多对多**：列出每个用户的姓名和他参与的项目数量。

**Q8 窗口函数**：在每个项目内部，按 `position` 给任务编号（`row_number`），并算出每个任务在本项目内的排名百分比。

**Q9 窗口函数进阶**：每个负责人最近创建的 2 个任务（提示：`row_number() OVER (PARTITION BY assignee_id ORDER BY created_at DESC)` 外面再套一层 `WHERE rn <= 2`）。

**Q10 写操作**：把 `TASK` 项目里所有 `todo` 且优先级 `urgent` 的任务改成 `doing`，用 `RETURNING` 返回被改的行数。

**Q11 事务**：在一个事务里做三件事——插入一条任务、把它的 `position` 设为项目内最大值 + 1、插入一条评论；然后故意让第三步失败（比如违反 `CHECK`），验证前两步是否回滚。

**Q12 性能**：先 `EXPLAIN ANALYZE` 一个"按项目 + 状态查任务"的查询；然后建索引再跑一次。把两次的 `actual time` 和 `Scan` 类型记下来。

---

## 6. 索引与 EXPLAIN：数据库性能的全部秘密

### 先看数字再谈优化

```sql
\timing on
EXPLAIN ANALYZE
SELECT * FROM tasks WHERE project_id = 'aaaa...' AND status = 'todo';
```

输出里只看四个东西：

| 字段 | 含义 |
| --- | --- |
| `Seq Scan` / `Index Scan` / `Bitmap Heap Scan` | 扫描方式。**Seq Scan 不一定是坏的**（小表全读更快） |
| `cost=0.00..35.50` | 估算代价（相对值），第一个数是启动代价 |
| `rows=5` | 估算行数；和 `actual rows` 差很多 → 统计信息过期，`ANALYZE` 一下 |
| `actual time=0.02..0.15` | 真实耗时（毫秒），`EXPLAIN` 不带 `ANALYZE` 时没有 |

### 五种索引，够你用到上线

```sql
-- 1. 普通索引：最常用
CREATE INDEX idx_tasks_project_status ON tasks (project_id, status);

-- 2. 复合索引：注意"最左前缀"
--    能加速 (project_id) 和 (project_id, status)，不能加速单独查 status
CREATE INDEX idx_tasks_project_status_position ON tasks (project_id, status, position);

-- 3. 部分索引：只索引真正会被查的行（软删除场景必备）
CREATE INDEX idx_tasks_active ON tasks (project_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_projects_key_active ON projects (key) WHERE deleted_at IS NULL;

-- 4. 唯一索引：约束 + 查询加速，一举两得
CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email));

-- 5. 覆盖索引：把要查的列直接放进索引，避免回表
CREATE INDEX idx_tasks_cover ON tasks (project_id, status) INCLUDE (title, position);
```

### 索引失效的五个经典原因

1. **列上套了函数**：`WHERE lower(email) = 'a@b.com'` 用不上 `email` 的普通索引——要么建函数索引（上面的 4），要么改写法。
2. **类型不匹配**：`WHERE id = 123`（id 是 uuid）会走隐式转换。
3. **`LIKE '%关键词'`**：前面带 `%` 用不上 B-tree；需要全文检索或 `pg_trgm`。
4. **选择性太低**：`WHERE status = 'todo'` 如果 95% 的行都是 todo，优化器宁可全表扫。
5. **复合索引不满足最左前缀**：建了 `(a, b)` 却只查 `b`。

---

## 7. 事务与并发：为什么"先查再改"会出错

```sql
BEGIN;
UPDATE tasks SET status = 'done' WHERE id = '...';
COMMIT;
-- 出错就 ROLLBACK; 部分回滚用 SAVEPOINT
```

### ACID 一句话版

- **A** 原子性：要么全成，要么全不成。
- **C** 一致性：约束始终成立（外键、CHECK、唯一）。
- **I** 隔离性：并发事务互相看不见中间状态。
- **D** 持久性：`COMMIT` 返回后，断电也不丢。

### PostgreSQL 的隔离级别

| 级别 | PG 里的实际行为 |
| --- | --- |
| Read Uncommitted | **等同于 Read Committed**（PG 不允许脏读） |
| Read Committed | 默认。每条语句看到"语句开始时的快照"；同一事务里两次查询可能不同 |
| Repeatable Read | 事务内快照固定；写冲突时报 `could not serialize access` |
| Serializable | 串行化快照隔离（SSI），冲突时让你重试 |

**新手最容易踩的坑**（02 里那个乐观锁挑战就来自这里）：

```
时刻 1  请求 A: SELECT status FROM tasks WHERE id=1;   -- 'todo'
时刻 2  请求 B: UPDATE tasks SET status='done' WHERE id=1;  -- 提交
时刻 3  请求 A: UPDATE tasks SET status='doing' WHERE id=1; -- 覆盖了 B！
```

两种解法：

```sql
-- 悲观锁：先锁住这一行
SELECT * FROM tasks WHERE id = '...' FOR UPDATE;

-- 乐观锁：带版本号更新，改不到就是有人抢先了
UPDATE tasks SET status = 'doing', version = version + 1
WHERE id = '...' AND version = 3;   -- 影响 0 行 → 返回 409
```

---

## 8. 权限与备份（第 9 周部署会用到）

```sql
-- 应用账号只给够用的权限
CREATE ROLE taskboard_app LOGIN PASSWORD '...';
GRANT CONNECT ON DATABASE taskboard TO taskboard_app;
GRANT USAGE ON SCHEMA public TO taskboard_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO taskboard_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO taskboard_app;
```

```powershell
# 逻辑备份（自定义格式，可选择性恢复）
pg_dump -h localhost -U postgres -Fc taskboard > taskboard.dump

# 恢复到一个新库
createdb -h localhost -U postgres taskboard_restore
pg_restore -h localhost -U postgres -d taskboard_restore taskboard.dump
```

**恢复演练**是本周的作业之一：备份 → 删一张表 → 恢复 → 数据回来。没演练过的备份等于没有备份。

---

## 9. 十个常见坑

| # | 坑 | 正确做法 |
| --- | --- | --- |
| 1 | `WHERE col = NULL` 永远不成立 | `WHERE col IS NULL` |
| 2 | `count(*)` 和 `count(col)` 结果不同 | `count(col)` 不数 NULL，想数行就用 `count(*)` |
| 3 | `LIMIT` 不配 `ORDER BY` | 顺序不确定，分页会重复/漏行 |
| 4 | 用 `float` 存金额 | 用 `numeric(12,2)` |
| 5 | 时间存 `timestamp` | 存 `timestamptz`，永远 |
| 6 | 字符串拼 SQL | 参数化查询（`$1`），ORM 也是这么做的 |
| 7 | 长事务（开了事务去调外部接口） | 事务里只做数据库操作 |
| 8 | 软删除后唯一索引冲突 | 用部分唯一索引 `WHERE deleted_at IS NULL` |
| 9 | 从不 `ANALYZE` | 大批量写入后 `ANALYZE 表名`，否则执行计划会错 |
| 10 | 连接数开太大 | 单机 20 个连接足够；用连接池（第 4 周的 `pg.Pool`） |

---

## 10. 参考答案

<details>
<summary>点开前先自己写一遍</summary>

**Q1**

```sql
SELECT id, title, priority, created_at
FROM tasks
WHERE project_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND status = 'todo'
ORDER BY priority DESC, created_at DESC;
```

注意：`priority` 是 enum，顺序按**定义时的顺序**（low→medium→high→urgent）比较，`DESC` 正好是紧急优先。如果 enum 定义顺序反了，这里就会错——这是 enum 的隐藏陷阱。

**Q2**

```sql
SELECT id, title, position
FROM tasks
WHERE project_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
ORDER BY position
LIMIT 2 OFFSET 2;
```

不写 `ORDER BY` 时返回顺序由物理存储决定，两次查询可能不同 → 分页会丢行或重复。

**Q3**

```sql
SELECT p.name, count(t.id) AS task_count
FROM projects p
JOIN tasks t ON t.project_id = p.id AND t.deleted_at IS NULL
GROUP BY p.id, p.name
HAVING count(t.id) >= 3;
```

`GROUP BY p.id, p.name` 而不是只按 name 分组——重名项目会合并。

**Q4**

```sql
SELECT t.title, u.name AS assignee
FROM tasks t
JOIN users u ON u.id = t.assignee_id;
```

**Q5**

```sql
SELECT t.title, coalesce(u.name, '未分配') AS assignee
FROM tasks t
LEFT JOIN users u ON u.id = t.assignee_id;
```

把 `u.name IS NULL` 写在 `WHERE` 里会**把未分配的行过滤掉**——LEFT JOIN 的 ON 条件决定"怎么连"，WHERE 决定"连完留哪些"。

**Q6**

```sql
-- 写法一：反连接（推荐）
SELECT u.name
FROM users u
LEFT JOIN tasks t ON t.assignee_id = u.id
WHERE t.id IS NULL;

-- 写法二：NOT EXISTS（也推荐，语义最清楚）
SELECT u.name FROM users u
WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.assignee_id = u.id);

-- ⚠️ NOT IN 的坑：子查询里只要有 NULL，整个结果就是空
-- WHERE u.id NOT IN (SELECT assignee_id FROM tasks)  ← assignee_id 有 NULL，永远返回 0 行
```

**Q7**

```sql
SELECT u.name, count(pm.project_id) AS project_count
FROM users u
LEFT JOIN project_members pm ON pm.user_id = u.id
GROUP BY u.id, u.name
ORDER BY project_count DESC;
```

**Q8**

```sql
SELECT title,
       row_number() OVER (PARTITION BY project_id ORDER BY position) AS seq,
       percent_rank() OVER (PARTITION BY project_id ORDER BY position) AS pct
FROM tasks
WHERE deleted_at IS NULL;
```

**Q9**

```sql
SELECT * FROM (
  SELECT title, assignee_id,
         row_number() OVER (PARTITION BY assignee_id ORDER BY created_at DESC) AS rn
  FROM tasks
  WHERE assignee_id IS NOT NULL
) t
WHERE rn <= 2;
```

窗口函数不能直接写在 `WHERE` 里——它在 SELECT 阶段才计算，所以要套一层子查询（回想第 3 节的执行顺序）。

**Q10**

```sql
UPDATE tasks
SET status = 'doing', updated_at = now()
WHERE project_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND status = 'todo'
  AND priority = 'urgent'
RETURNING id, title;
```

**Q11**

```sql
BEGIN;
INSERT INTO tasks (project_id, title, created_by, position)
VALUES ('aaaa...', '新任务', '1111...', 99);
SAVEPOINT sp1;
-- 故意违反 CHECK：title 为空
INSERT INTO comments (task_id, author_id, body) VALUES ('不存在的task', '1111...', '');
ROLLBACK TO SAVEPOINT sp1;   -- 或直接 ROLLBACK 整个事务
COMMIT;
```

验证：`SELECT count(*) FROM tasks WHERE title = '新任务'` → 0，说明回滚生效。

**Q12**

```sql
EXPLAIN ANALYZE
SELECT id, title FROM tasks
WHERE project_id = 'aaaa...' AND status = 'todo' AND deleted_at IS NULL;

CREATE INDEX idx_tasks_project_status ON tasks (project_id, status) WHERE deleted_at IS NULL;

EXPLAIN ANALYZE
SELECT id, title FROM tasks
WHERE project_id = 'aaaa...' AND status = 'todo' AND deleted_at IS NULL;
```

数据量小时你可能看到 `Seq Scan` 反而更快——**这是正确的**。索引只有在"要读的行远少于总行数"时才划算。想看差别，用 `generate_series` 造 10 万行再测。

</details>

---

## 11. 自测十问

1. `WHERE` 和 `HAVING` 的区别是什么？为什么聚合函数不能写在 `WHERE` 里？
2. `INNER JOIN` 和 `LEFT JOIN` 的区别？把右表条件写在 `ON` 和 `WHERE` 有什么不同？
3. 复合索引 `(a, b)` 能加速 `WHERE b = ?` 吗？为什么？
4. `EXPLAIN` 和 `EXPLAIN ANALYZE` 的区别？后者有什么风险？
5. 什么是"回表"？覆盖索引怎么避免它？
6. `timestamp` 和 `timestamptz` 存的东西有什么不同？
7. 为什么 `SELECT ... FOR UPDATE` 能解决"先查再改"的并发问题？它有什么代价？
8. 软删除为什么会让唯一索引失效？怎么解决？
9. `count(*)` 在大表上为什么慢？有什么替代方案？
10. 一次 `COMMIT` 返回后，数据一定在磁盘上了吗？（提示：WAL、`synchronous_commit`）

---

## 12. 资源

| 资源 | 用途 |
| --- | --- |
| [PostgreSQL 官方教程](https://www.postgresql.org/docs/current/tutorial.html) | 第一遍通读，1–3 章足够 |
| [EXPLAIN 官方文档](https://www.postgresql.org/docs/current/using-explain.html) | 第 6 节看不懂时对照 |
| [pgexercises.com](https://pgexercises.com/) | 免费在线练习，按难度分级，做完 20 题 SQL 就稳了 |
| [Use The Index, Luke](https://use-the-index-luke.com/) | 索引与 SQL 性能的经典免费书（前半本足够） |
| [SQLBolt](https://sqlbolt.com/) | 完全零基础时的交互式入门（2 小时） |

---

## 13. 本周交付物

- [ ] 5 张表建好，`\d tasks` 能看到约束和索引
- [ ] 12 道练习全部跑通，答案写进 `notes/sql-week.md`
- [ ] 一份 `EXPLAIN ANALYZE` 前后对比（Q12）
- [ ] 一次备份 → 删表 → 恢复的演练记录
- [ ] 能不看答案，写出"每个项目未完成任务数 + 负责人姓名"这条查询
