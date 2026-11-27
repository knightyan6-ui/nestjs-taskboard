# 第 2 周巩固记录 · 依赖注入

> 每题格式：先写「预期」，动手，再写「实际结论」。结论必须是自己的话，不能抄文档。
> 建议顺序：3 → 1 → 4 → 2 → 8 → 6 → 7 → 5（从快到慢、从具体到抽象）

---

## 3. 删掉 `exports`（5 分钟，热身）

**做法**：把 `TasksService` 从 `TasksModule` 的 `exports` 删掉，再到 `AppModule` 的某个 provider 里注入它。

**预期**：启动失败，报"找不到依赖"。

**报错原文**：

```

```

**结论**（为什么 `providers` 有还不够？）：

```

```

---

## 1. 凭记忆重建一个模块（30 分钟）

**做法**：不参考 `tasks`，新建 `ReportsModule`：`REPORTS_REPOSITORY` 令牌 + 接口 + `useClass` 实现 + Service + Controller（一个 `GET /reports` 就够）。

**卡在哪里**（记下具体位置，这就是你还没形成肌肉记忆的地方）：

```

```

**结论**（为什么 Controller 注入接口、模块注册实现？）：

```

```

---

## 4. `@Global` 对照实验（15 分钟）

**做法**：`ConfigModule.forRoot()` 去掉 `isGlobal: true`，给用到 `ConfigService` 的模块逐个补 `imports: [ConfigModule]`。

**改了哪几个文件**：

```

```

**结论**（全局模块省了什么、牺牲了什么？什么时候可以接受？）：

```

```

---

## 2. 三种 provider 各用一次（30 分钟）

| 方式 | 用在哪 | 关键代码一行 |
| --- | --- | --- |
| `useClass` | repository 实现 | |
| `useValue` | 测试假对象 | |
| `useFactory` | 假 `DbConnection`（`await` 500ms） | |

**实测的启动日志顺序**（贴"连接成功"和 `OnModuleInit` 的先后）：

```

```

**结论**（异步 provider 为什么会阻塞依赖它的模块？）：

```

```

---

## 8. 手动从容器取实例（10 分钟）

**做法**：`app.get(TASKS_REPOSITORY)` 和 `moduleRef.get(TASKS_REPOSITORY)` 各取一次，打印是否同一个对象。

**结果**（是同一个实例吗？为什么？）：

```

```

**结论**（"容器 = Map<token, instance>" 这句话你现在的理解）：

```

```

---

## 6. 请求作用域（20 分钟）

**做法**：`@Injectable({ scope: Scope.REQUEST })` 加在 `TasksService` 上。

**观察**：哪些 provider 被迫跟着变？

```

```

**结论**（"作用域沿依赖链向上传染"具体是怎么发生的？为什么它会拖慢性能？）：

```

```

---

## 7. `forRootAsync`（20 分钟）

**做法**：给 `ClockModule` 加 `forRootAsync()`，`inject: [ConfigService]` 读时区。

**两个版本的关键差异**（代码结构上）：

```

```

**结论**（什么时候必须 `forRootAsync`？）：

```

```

---

## 5. 循环依赖（30 分钟，最重要）

**做法**：`TasksService` 注入 `CommentsService`，`CommentsService` 注入 `TasksService`。

**原始报错**：

```

```

**修好之后的写法**（`forwardRef` 那几行）：

```

```

**结论**（为什么说"遇到循环依赖先想设计，再想 `forwardRef`"？这个场景抽第三个服务该怎么抽？）：

```

```

---

## 收尾

- [ ] 至少 5 题写了结论
- [ ] `pnpm test` 仍全绿
- [ ] 把这份文件提交：`docs(week2): 记录依赖注入巩固结论`
