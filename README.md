# 项目进度管理器 · `dsh-project-progress`

一个独立的 DSH 插件：把五层协议栈的目标、范围、阶段、里程碑、任务和当前进度放进同一份可实时读写的项目状态里。

它不是静态文档，也不是只有 UI 的看板：

- **Host 持久化**：`data.json` 原子写入 + `.bak`；
- **同源 HTTP API**：`/project-progress/api/*`；
- **Web 面板**：侧边栏「项目进度」，3 秒轮询同步；
- **Agent 工具**：`pp_*`，与面板共用同一份 store；
- **目标倒推**：项目使命 / scope.in / scope.out / 五层目标 / 里程碑验收条件；
- **可执行进度**：层进度、阶段、里程碑状态、任务状态和活动日志。

## 数据位置

优先级：

```text
PROJECT_PROGRESS_DIR
  > config.dataDir
  > <profile>/project-progress
  > ~/.dsh/project-progress
```

默认写入 profile 下的 `project-progress/data.json`，首次读取自动 seed。

## 安装

```powershell
# 在 DSH 中安装 workspace bundle
plugin_manager action=install_bundle target=<absolute-path-to-project-progress>
```

安装后重启或刷新当前 Web UI，侧边栏会出现「项目进度」。

## Web 面板

- 顶部：项目名称、使命、总进度环、最近同步时间；
- 范围：IN / OUT 两组标签；
- 五层卡片：L1 风险 / L2 协议 / L3 Agent / L4 委托 / L5 治理；
- 每层：总目标、阶段、进度、下一里程碑、里程碑状态、任务；
- 任务状态下拉：`todo / in_progress / blocked / done`；
- 每层可直接新增任务；
- 「编辑范围」可修改使命与 scope；
- 每 3 秒自动同步，也可手动刷新；
- 「最近活动」显示最近更新。

## API

所有写操作需要请求头：

```text
x-project-progress: 1
```

| 方法 | 路径 | 作用 |
|---|---|---|
| `GET` | `/project-progress/api/health` | 健康检查 |
| `GET` | `/project-progress/api/state` | 完整状态 + summary |
| `PATCH` | `/project-progress/api/project` | 名称/使命/日期/scope |
| `PATCH` | `/project-progress/api/layers/:layerId` | 层目标/阶段/进度/下一里程碑 |
| `PATCH` | `/project-progress/api/layers/:layerId/milestones/:milestoneId` | 里程碑状态 |
| `POST` | `/project-progress/api/tasks` | 新增任务 |
| `PATCH` | `/project-progress/api/tasks/:taskId` | 更新任务 |
| `POST` | `/project-progress/api/reset` | 重置，需 `confirm:true` |

## Agent 工具

| 工具 | 作用 |
|---|---|
| `pp_state` | 读取完整进度与 summary |
| `pp_set_scope` | 改使命/日期/scope |
| `pp_update_layer` | 改层进度/阶段/目标/下一里程碑 |
| `pp_update_milestone` | 改里程碑状态 |
| `pp_add_task` | 加任务 |
| `pp_update_task` | 改任务状态/证据 |

## 数据模型

```text
project
  name / mission / startDate / targetDate
  scope.in / scope.out
  overallProgress          # 由 layers 加权计算

layers[]
  id / name / goal / stage / progress / weight
  nextMilestone
  milestones[]
    id / title / status / exit / evidence

tasks[]
  id / layerId / title / status / priority / owner / due / evidence

activity[]
  id / at / actor / action / detail
```

总进度 = 各层 `progress × weight` 的加权平均。层进度是内部估算，不是对外承诺。

## 更新约定

**每完成一个可验证步骤，立即更新一次进度插件，不攒到最后。**

一个“步骤”指：

- 新增/修改了代码或测试，并且测试通过；
- 新增/修改了协议、文档或里程碑；
- 完成一个里程碑或任务；
- 修复了一个明确问题。

更新顺序：

1. 更新对应 layer 的 `progress` / `nextMilestone` / `stage`；
2. 更新 milestone 的 `status`；
3. 更新 task 的 `status` 和 `evidence`；
4. 跑 `project-progress` 的测试；
5. 确认 live 数据里的 `overallProgress`、层进度、任务数；
6. 如果 UI 没刷新，说明需要重载/重启，不假装已经显示。

原则：

- 没有测试/证据的，不标 `done`；
- 不把 `in_progress` 写成 `done`；
- 不为了好看改数字；
- 进度是内部估算，不是对外承诺。

## 开发

```powershell
cd project-progress
npm test
```

当前 seed 来自 `contract-kernel/ROADMAP-FIVE-LAYERS.md` 的五层进度快照，加权总进度 **83.6%**：

| 层 | 当前 |
|---|---|
| L1 风险层 | 45% · S1 |
| L2 协议层 | 90% · S2 |
| L3 Agent 层 | 99% · S1 |
| L4 委托层 | 85% · S1 |
| L5 治理层 | 70% · S1 |
