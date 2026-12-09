import test from 'node:test';
import assert from 'node:assert/strict';
import { createInMemoryStore } from '../lib/store.js';
import {
  addTask,
  getState,
  updateLayer,
  updateMilestone,
  updateProject,
  updateTask,
} from '../lib/service.js';

function fresh() {
  return createInMemoryStore();
}

test('seed state has five layers, goals, scope and tasks', async () => {
  const store = fresh();
  const state = await getState(store);
  assert.equal(state.ok, true);
  assert.equal(state.layers.length, 5);
  assert.equal(state.project.name, '保平 · 契约内核');
  assert.ok(state.project.scope.in.length >= 3);
  assert.ok(state.project.scope.out.length >= 3);
  assert.ok(state.project.overallProgress > 0);
  assert.ok(state.tasks.length >= 5);
});

test('updating a layer recomputes overall progress', async () => {
  const store = fresh();
  const before = await getState(store);
  const next = await updateLayer(store, 'L2', { progress: 95, stage: 'S3' });
  assert.equal(next.layer.progress, 95);
  assert.equal(next.layer.stage, 'S3');
  assert.ok(next.summary.overallProgress > before.project.overallProgress);
});

test('scope and mission can be changed', async () => {
  const store = fresh();
  const result = await updateProject(store, {
    mission: '新的使命',
    scope: { in: ['A', 'B'], out: ['C'] },
  });
  assert.equal(result.project.mission, '新的使命');
  assert.deepEqual(result.project.scope.in, ['A', 'B']);
  assert.deepEqual(result.project.scope.out, ['C']);
});

test('task add/update flows through summary', async () => {
  const store = fresh();
  const added = await addTask(store, { layerId: 'L2', title: '新增任务', priority: 'P0' });
  assert.equal(added.task.status, 'todo');
  assert.equal(added.task.priority, 'P0');

  const updated = await updateTask(store, added.task.id, {
    status: 'done',
    evidence: ['tests/core.test.mjs'],
  });
  assert.equal(updated.task.status, 'done');
  assert.deepEqual(updated.task.evidence, ['tests/core.test.mjs']);
  assert.equal(updated.summary.tasksByStatus.done, 64);
});

test('milestone status can be updated', async () => {
  const store = fresh();
  const result = await updateMilestone(store, 'L2', 'L2-M4', { status: 'in_progress' });
  assert.equal(result.milestone.status, 'in_progress');
  assert.equal(result.summary.layers, 5);
});
