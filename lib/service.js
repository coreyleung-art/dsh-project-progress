import { ApiError, MILESTONE_STATUSES, PRIORITIES, STAGES, TASK_STATUSES, createSeedDocument, nowIso, summaryOf } from './model.js';

function requireString(value, field, max = 500) {
  if (typeof value !== 'string' || value.trim() === '') throw new ApiError('invalid_argument', `${field} 必填`);
  const text = value.trim();
  if (text.length > max) throw new ApiError('invalid_argument', `${field} 过长`);
  return text;
}

function optionalString(value, field, max = 500) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') throw new ApiError('invalid_argument', `${field} 必须是字符串`);
  const text = value.trim();
  if (text.length > max) throw new ApiError('invalid_argument', `${field} 过长`);
  return text;
}

function optionalDate(value, field) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new ApiError('invalid_argument', `${field} 必须是日期字符串或 null`);
  }
  return value;
}

function clampProgress(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new ApiError('invalid_argument', 'progress 必须是数字');
  return Math.max(0, Math.min(100, Math.round(n * 10) / 10));
}

function activityEntry(actor, action, detail) {
  return {
    id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    at: nowIso(),
    actor: typeof actor === 'string' && actor.trim() ? actor.trim() : 'agent',
    action,
    detail,
  };
}

export async function getState(store) {
  const document = await store.read();
  return {
    ok: true,
    project: document.project,
    layers: document.layers,
    tasks: document.tasks,
    activity: document.activity.slice(-60).reverse(),
    summary: summaryOf(document),
    updatedAt: document.updatedAt,
  };
}

export async function updateProject(store, patch, actor = 'agent') {
  if (!patch || typeof patch !== 'object') throw new ApiError('invalid_argument', 'patch 必填');
  return store.mutate((draft) => {
    if (patch.name !== undefined) draft.project.name = requireString(patch.name, 'name', 120);
    if (patch.mission !== undefined) draft.project.mission = requireString(patch.mission, 'mission', 500);
    if (patch.startDate !== undefined) draft.project.startDate = optionalDate(patch.startDate, 'startDate');
    if (patch.targetDate !== undefined) draft.project.targetDate = optionalDate(patch.targetDate, 'targetDate');
    if (patch.scope !== undefined) {
      if (!patch.scope || typeof patch.scope !== 'object') throw new ApiError('invalid_argument', 'scope 必填');
      if (patch.scope.in !== undefined) {
        if (!Array.isArray(patch.scope.in)) throw new ApiError('invalid_argument', 'scope.in 必须是数组');
        draft.project.scope.in = patch.scope.in.map((value) => requireString(value, 'scope.in[]', 200));
      }
      if (patch.scope.out !== undefined) {
        if (!Array.isArray(patch.scope.out)) throw new ApiError('invalid_argument', 'scope.out 必须是数组');
        draft.project.scope.out = patch.scope.out.map((value) => requireString(value, 'scope.out[]', 200));
      }
    }
    draft.activity.push(activityEntry(actor, 'project.update', '更新项目目标/范围'));
    return { project: draft.project };
  }).then(({ result, document }) => ({ ok: true, project: result.project, summary: summaryOf(document) }));
}

export async function updateLayer(store, layerId, patch, actor = 'agent') {
  const id = requireString(layerId, 'layerId', 40);
  if (!patch || typeof patch !== 'object') throw new ApiError('invalid_argument', 'patch 必填');
  return store.mutate((draft) => {
    const layer = draft.layers.find((item) => item.id === id);
    if (!layer) throw new ApiError('not_found', `Layer 不存在: ${id}`);
    if (patch.goal !== undefined) layer.goal = requireString(patch.goal, 'goal', 500);
    if (patch.nextMilestone !== undefined) layer.nextMilestone = optionalString(patch.nextMilestone, 'nextMilestone', 200);
    if (patch.progress !== undefined) layer.progress = clampProgress(patch.progress);
    if (patch.stage !== undefined) {
      if (!STAGES.includes(patch.stage)) throw new ApiError('invalid_argument', `stage 必须是 ${STAGES.join('/')}`);
      layer.stage = patch.stage;
    }
    draft.activity.push(activityEntry(actor, 'layer.update', `${id} → ${layer.progress}% ${layer.stage}`));
    return { layer };
  }).then(({ result, document }) => ({ ok: true, layer: result.layer, summary: summaryOf(document) }));
}

export async function updateMilestone(store, layerId, milestoneId, patch, actor = 'agent') {
  const layerKey = requireString(layerId, 'layerId', 40);
  const milestoneKey = requireString(milestoneId, 'milestoneId', 80);
  if (!patch || typeof patch !== 'object') throw new ApiError('invalid_argument', 'patch 必填');
  return store.mutate((draft) => {
    const layer = draft.layers.find((item) => item.id === layerKey);
    if (!layer) throw new ApiError('not_found', `Layer 不存在: ${layerKey}`);
    const milestone = layer.milestones.find((item) => item.id === milestoneKey);
    if (!milestone) throw new ApiError('not_found', `Milestone 不存在: ${milestoneKey}`);
    if (patch.status !== undefined) {
      if (!MILESTONE_STATUSES.includes(patch.status)) {
        throw new ApiError('invalid_argument', `status 必须是 ${MILESTONE_STATUSES.join('/')}`);
      }
      milestone.status = patch.status;
    }
    if (patch.title !== undefined) milestone.title = requireString(patch.title, 'title', 160);
    if (patch.exit !== undefined) milestone.exit = optionalString(patch.exit, 'exit', 300) ?? '';
    draft.activity.push(activityEntry(actor, 'milestone.update', `${milestoneKey} → ${milestone.status}`));
    return { milestone };
  }).then(({ result, document }) => ({ ok: true, milestone: result.milestone, summary: summaryOf(document) }));
}

export async function addTask(store, input, actor = 'agent') {
  if (!input || typeof input !== 'object') throw new ApiError('invalid_argument', 'input 必填');
  const layerId = requireString(input.layerId, 'layerId', 40);
  const title = requireString(input.title, 'title', 200);
  return store.mutate((draft) => {
    if (!draft.layers.some((layer) => layer.id === layerId)) {
      throw new ApiError('not_found', `Layer 不存在: ${layerId}`);
    }
    const task = {
      id: `tsk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      layerId,
      title,
      status: input.status === undefined ? 'todo' : input.status,
      priority: input.priority === undefined ? 'P2' : input.priority,
      owner: optionalString(input.owner, 'owner', 80) ?? '',
      due: optionalDate(input.due, 'due') ?? null,
      evidence: Array.isArray(input.evidence) ? input.evidence.map((value) => requireString(value, 'evidence[]', 300)) : [],
      updatedAt: nowIso(),
    };
    if (!TASK_STATUSES.includes(task.status)) throw new ApiError('invalid_argument', `status 必须是 ${TASK_STATUSES.join('/')}`);
    if (!PRIORITIES.includes(task.priority)) throw new ApiError('invalid_argument', `priority 必须是 ${PRIORITIES.join('/')}`);
    draft.tasks.push(task);
    draft.activity.push(activityEntry(actor, 'task.add', `${task.id} ${task.title}`));
    return { task };
  }).then(({ result, document }) => ({ ok: true, task: result.task, summary: summaryOf(document) }));
}

export async function updateTask(store, taskId, patch, actor = 'agent') {
  const id = requireString(taskId, 'taskId', 80);
  if (!patch || typeof patch !== 'object') throw new ApiError('invalid_argument', 'patch 必填');
  return store.mutate((draft) => {
    const task = draft.tasks.find((item) => item.id === id);
    if (!task) throw new ApiError('not_found', `Task 不存在: ${id}`);
    if (patch.title !== undefined) task.title = requireString(patch.title, 'title', 200);
    if (patch.status !== undefined) {
      if (!TASK_STATUSES.includes(patch.status)) throw new ApiError('invalid_argument', `status 必须是 ${TASK_STATUSES.join('/')}`);
      task.status = patch.status;
    }
    if (patch.priority !== undefined) {
      if (!PRIORITIES.includes(patch.priority)) throw new ApiError('invalid_argument', `priority 必须是 ${PRIORITIES.join('/')}`);
      task.priority = patch.priority;
    }
    if (patch.owner !== undefined) task.owner = optionalString(patch.owner, 'owner', 80) ?? '';
    if (patch.due !== undefined) task.due = optionalDate(patch.due, 'due');
    if (patch.evidence !== undefined) {
      if (!Array.isArray(patch.evidence)) throw new ApiError('invalid_argument', 'evidence 必须是数组');
      task.evidence = patch.evidence.map((value) => requireString(value, 'evidence[]', 300));
    }
    task.updatedAt = nowIso();
    draft.activity.push(activityEntry(actor, 'task.update', `${task.id} → ${task.status}`));
    return { task };
  }).then(({ result, document }) => ({ ok: true, task: result.task, summary: summaryOf(document) }));
}

export async function resetState(store, actor = 'agent') {
  const document = await store.write(createSeedDocument());
  return {
    ok: true,
    project: document.project,
    summary: summaryOf(document),
    activity: document.activity,
  };
}
