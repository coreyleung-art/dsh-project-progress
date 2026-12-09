import {
  addTask,
  getState,
  updateLayer,
  updateMilestone,
  updateProject,
  updateTask,
} from './service.js';
import { getStore } from './store.js';

export const inject = ['tools'];

const OUTPUT = {
  schema: { type: 'object', additionalProperties: true },
  render(_args, value) {
    return [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }];
  },
};

function register(ctx, definition) {
  return ctx.effect(
    () => ctx.tools.register(definition),
    `project-progress: tool ${definition.name}`,
  );
}

function wrap(fn) {
  return async (args) => fn(args ?? {});
}

const TASK_STATUS = { type: 'string', enum: ['todo', 'in_progress', 'blocked', 'done'] };
const PRIORITY = { type: 'string', enum: ['P0', 'P1', 'P2', 'P3'] };

export function apply(ctx) {
  const store = getStore(ctx);

  register(ctx, {
    name: 'pp_state',
    description: '读取五层协议栈项目进度：总进度、各层目标/阶段/里程碑、任务与最近活动。只读。开始任何进度更新前先调用它。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: OUTPUT,
    execute: wrap(async () => getState(store)),
  });

  register(ctx, {
    name: 'pp_set_scope',
    description: '修改项目名称、使命、目标开始/结束日期或范围。scope.in 是明确要做的，scope.out 是明确不做的。只传要改的字段。',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 120 },
        mission: { type: 'string', minLength: 1, maxLength: 500 },
        startDate: { type: 'string', description: 'YYYY-MM-DD 或 ISO 时间；传 null 清空' },
        targetDate: { type: 'string', description: 'YYYY-MM-DD 或 ISO 时间；传 null 清空' },
        scope: {
          type: 'object',
          properties: {
            in: { type: 'array', items: { type: 'string' } },
            out: { type: 'array', items: { type: 'string' } },
          },
          additionalProperties: false,
        },
      },
      additionalProperties: false,
    },
    output: OUTPUT,
    execute: wrap(async (args) => updateProject(store, args, 'agent')),
  });

  register(ctx, {
    name: 'pp_update_layer',
    description: '更新某一层的总目标、当前阶段、完成度或下一里程碑。layerId 例如 L2；progress 是 0–100。',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string', description: 'L1 / L2 / L3 / L4 / L5' },
        progress: { type: 'number', minimum: 0, maximum: 100 },
        stage: { type: 'string', enum: ['S0', 'S1', 'S2', 'S3', 'S4'] },
        goal: { type: 'string', minLength: 1, maxLength: 500 },
        nextMilestone: { type: 'string', maxLength: 200 },
      },
      required: ['layerId'],
      additionalProperties: false,
    },
    output: OUTPUT,
    execute: wrap(async ({ layerId, ...patch }) => updateLayer(store, layerId, patch, 'agent')),
  });

  register(ctx, {
    name: 'pp_update_milestone',
    description: '更新某层某个里程碑的状态、标题或验收条件。milestoneId 例如 L2-M4。',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string' },
        milestoneId: { type: 'string' },
        status: { type: 'string', enum: ['todo', 'in_progress', 'blocked', 'done'] },
        title: { type: 'string', minLength: 1, maxLength: 160 },
        exit: { type: 'string', maxLength: 300 },
      },
      required: ['layerId', 'milestoneId'],
      additionalProperties: false,
    },
    output: OUTPUT,
    execute: wrap(async ({ layerId, milestoneId, ...patch }) => updateMilestone(store, layerId, milestoneId, patch, 'agent')),
  });

  register(ctx, {
    name: 'pp_add_task',
    description: '在某一层新增任务。title 必填；layerId 例如 L2；priority 默认 P2；status 默认 todo。',
    parameters: {
      type: 'object',
      properties: {
        layerId: { type: 'string' },
        title: { type: 'string', minLength: 1, maxLength: 200 },
        status: TASK_STATUS,
        priority: PRIORITY,
        owner: { type: 'string', maxLength: 80 },
        due: { type: 'string', description: 'YYYY-MM-DD 或 ISO 时间' },
      },
      required: ['layerId', 'title'],
      additionalProperties: false,
    },
    output: OUTPUT,
    execute: wrap(async (args) => addTask(store, args, 'agent')),
  });

  register(ctx, {
    name: 'pp_update_task',
    description: '更新任务状态、优先级、负责人、截止日期或证据。把任务标成 done 时，最好同时给出 evidence。',
    parameters: {
      type: 'object',
      properties: {
        taskId: { type: 'string' },
        title: { type: 'string', minLength: 1, maxLength: 200 },
        status: TASK_STATUS,
        priority: PRIORITY,
        owner: { type: 'string', maxLength: 80 },
        due: { type: 'string', description: 'YYYY-MM-DD 或 ISO 时间' },
        evidence: { type: 'array', items: { type: 'string' } },
      },
      required: ['taskId'],
      additionalProperties: false,
    },
    output: OUTPUT,
    execute: wrap(async ({ taskId, ...patch }) => updateTask(store, taskId, patch, 'agent')),
  });
}
