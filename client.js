window.__ModuleLoader__.load({
  id: 'dsh-project-progress',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useCallback } = React;
    const NS = 'project-progress';
    const API = '/project-progress/api';

    const STAGE_LABEL = {
      S0: 'S0 设计',
      S1: 'S1 内核可执行',
      S2: 'S2 单场景可验证',
      S3: 'S3 试点可结算',
      S4: 'S4 生产',
    };
    const TASK_LABEL = {
      todo: '待开始',
      in_progress: '进行中',
      blocked: '阻塞',
      done: '已完成',
    };
    const MILESTONE_LABEL = {
      todo: '待开始',
      in_progress: '进行中',
      blocked: '阻塞',
      done: '已完成',
    };

    const CSS = `
      .pp-root{height:100%;overflow:auto;padding:22px 24px 40px;color:var(--dsw-alias-label-primary,#111827);background:var(--dsw-alias-bg-primary,#f7f8fa);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
      .pp-shell{max-width:1280px;margin:0 auto}
      .pp-top{display:flex;justify-content:space-between;gap:22px;align-items:flex-start;flex-wrap:wrap;margin-bottom:18px}
      .pp-eyebrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;color:var(--dsw-alias-brand-primary,#0f766e)}
      .pp-title{font-size:26px;font-weight:760;letter-spacing:-.03em;margin:7px 0 6px}
      .pp-mission{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6573);max-width:760px}
      .pp-top-right{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
      .pp-ring{--pp-value:0%;--pp-accent:var(--dsw-alias-brand-primary,#0f766e);--pp-track:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 9%,transparent);width:92px;height:92px;border-radius:50%;background:conic-gradient(var(--pp-accent) var(--pp-value),var(--pp-track) 0);display:flex;align-items:center;justify-content:center;position:relative;flex:none}
      .pp-ring:after{content:"";position:absolute;inset:8px;background:var(--dsw-alias-bg-primary,#f7f8fa);border-radius:50%}
      .pp-ring b{position:relative;z-index:1;font-size:22px;letter-spacing:-.04em}
      .pp-live{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--dsw-alias-label-secondary,#5b6573);border:1px solid var(--dsw-alias-border-l1,#e3e8ef);border-radius:999px;padding:6px 10px;background:var(--dsw-alias-bg-secondary,#fff)}
      .pp-dot{width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 4px rgba(16,185,129,.12)}
      .pp-actions{display:flex;gap:8px;flex-wrap:wrap}
      .pp-btn{border:1px solid var(--dsw-alias-border-l1,#d8dee8);background:var(--dsw-alias-bg-secondary,#fff);color:var(--dsw-alias-label-primary,#111827);border-radius:9px;padding:7px 11px;font-size:12px;cursor:pointer}
      .pp-btn:hover{background:var(--dsw-alias-bg-tertiary,#f2f5f9)}
      .pp-btn.primary{background:var(--dsw-alias-brand-primary,#0f766e);border-color:transparent;color:#fff}
      .pp-meta{display:flex;gap:14px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary,#5b6573);font-size:11.5px;margin-top:8px}
      .pp-scope{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0 18px}
      .pp-scope-box{border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-secondary,#fff);border-radius:14px;padding:14px 15px}
      .pp-scope-box h4{margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-secondary,#5b6573)}
      .pp-chips{display:flex;gap:6px;flex-wrap:wrap}
      .pp-chip{font-size:11.5px;border-radius:999px;padding:4px 9px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-primary,#f7f8fa)}
      .pp-chip.in{border-color:rgba(16,185,129,.35);background:rgba(16,185,129,.07)}
      .pp-chip.out{border-color:rgba(239,68,68,.25);background:rgba(239,68,68,.05);color:var(--dsw-alias-label-secondary,#5b6573)}
      .pp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:14px}
      .pp-card{border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-secondary,#fff);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:11px;min-width:0}
      .pp-card-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
      .pp-card-title{display:flex;gap:9px;align-items:center;min-width:0}
      .pp-layer-code{font-size:11px;font-weight:850;letter-spacing:.08em;border-radius:6px;padding:3px 6px;color:#fff;flex:none}
      .pp-card h3{margin:0;font-size:15px;letter-spacing:-.01em}
      .pp-stage{font-size:10.5px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);border-radius:999px;padding:3px 7px;color:var(--dsw-alias-label-secondary,#5b6573);white-space:nowrap}
      .pp-goal{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6573);margin:0}
      .pp-progress{display:flex;align-items:center;gap:9px}
      .pp-track{height:8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 8%,transparent);overflow:hidden;flex:1}
      .pp-fill{height:100%;border-radius:999px;background:var(--dsw-alias-brand-primary,#0f766e)}
      .pp-pct{font-size:11.5px;font-weight:700;min-width:34px;text-align:right}
      .pp-layer-controls{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
      .pp-mini{font-size:10.5px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-primary,#f7f8fa);color:inherit;border-radius:6px;padding:3px 6px;cursor:pointer}
      .pp-mini:hover{background:var(--dsw-alias-bg-tertiary,#eef2f7)}
      .pp-stage-select{font-size:10.5px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-primary,#f7f8fa);color:inherit;border-radius:6px;padding:3px 5px;max-width:118px}
      .pp-next{font-size:11.5px;line-height:1.5;border-left:2px solid var(--dsw-alias-brand-primary,#0f766e);padding-left:9px;color:var(--dsw-alias-label-secondary,#5b6573)}
      .pp-section-label{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:750;color:var(--dsw-alias-label-tertiary,#8a94a3);margin-top:2px}
      .pp-milestones{display:flex;flex-direction:column;gap:5px}
      .pp-milestone{display:flex;gap:7px;align-items:flex-start;font-size:11.5px;line-height:1.4}
      .pp-mdot{width:7px;height:7px;border-radius:50%;margin-top:3px;flex:none;background:#cbd5e1}
      .pp-mdot.done{background:#10b981}.pp-mdot.in_progress{background:#f59e0b}.pp-mdot.blocked{background:#ef4444}
      .pp-mtext{min-width:0;color:var(--dsw-alias-label-secondary,#5b6573)}
      .pp-mtext b{color:var(--dsw-alias-label-primary,#111827);font-weight:600}
      .pp-tasks{display:flex;flex-direction:column;gap:5px;margin-top:2px}
      .pp-task{display:flex;gap:7px;align-items:center;font-size:11.5px;min-width:0}
      .pp-task select{font-size:10.5px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);border-radius:6px;background:var(--dsw-alias-bg-primary,#f7f8fa);color:inherit;padding:3px 4px;max-width:92px}
      .pp-task-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-secondary,#5b6573)}
      .pp-task-title.done{text-decoration:line-through;opacity:.55}
      .pp-add{display:flex;gap:6px;margin-top:2px}
      .pp-add input{flex:1;min-width:0;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);border-radius:7px;padding:5px 8px;background:var(--dsw-alias-bg-primary,#f7f8fa);color:inherit;font-size:11.5px}
      .pp-edit{border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-secondary,#fff);border-radius:14px;padding:14px;margin:0 0 16px}
      .pp-edit label{display:block;font-size:11px;font-weight:700;color:var(--dsw-alias-label-secondary,#5b6573);margin:8px 0 4px}
      .pp-edit input,.pp-edit textarea{width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);border-radius:8px;padding:8px 9px;background:var(--dsw-alias-bg-primary,#f7f8fa);color:inherit;font-size:12px;font-family:inherit}
      .pp-edit textarea{min-height:74px;resize:vertical}
      .pp-edit-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
      .pp-activity{margin-top:18px;border:1px solid var(--dsw-alias-border-l1,#e3e8ef);background:var(--dsw-alias-bg-secondary,#fff);border-radius:14px;padding:14px}
      .pp-activity h4{margin:0 0 8px;font-size:12px}
      .pp-act{display:flex;gap:8px;font-size:11px;color:var(--dsw-alias-label-secondary,#5b6573);padding:4px 0;border-top:1px solid var(--dsw-alias-border-l1,#eef2f7)}
      .pp-act:first-of-type{border-top:none}
      .pp-act time{color:var(--dsw-alias-label-tertiary,#8a94a3);white-space:nowrap}
      .pp-error{border:1px solid rgba(239,68,68,.3);background:rgba(239,68,68,.06);color:#b91c1c;border-radius:10px;padding:9px 11px;font-size:12px;margin-bottom:12px}
      .pp-empty{font-size:12px;color:var(--dsw-alias-label-tertiary,#8a94a3);padding:8px 0}
      .pp-loading{display:flex;align-items:center;justify-content:center;height:60vh;color:var(--dsw-alias-label-secondary,#5b6573);font-size:13px}
      @media(max-width:900px){.pp-scope{grid-template-columns:1fr}.pp-root{padding:16px 14px 30px}.pp-title{font-size:22px}}
    `;

    async function request(path, options) {
      const response = await fetch(API + path, {
        ...options,
        headers: {
          'content-type': 'application/json',
          'x-project-progress': '1',
          'x-project-progress-operator': 'panel',
          ...(options && options.headers ? options.headers : {}),
        },
      });
      const payload = await response.json().catch(() => ({ ok: false, error: '返回不是 JSON' }));
      if (!response.ok || payload.ok === false) {
        throw new Error(payload.error || `请求失败: ${response.status}`);
      }
      return payload;
    }

    function formatTime(value) {
      if (!value) return '—';
      try {
        return new Date(value).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      } catch (_error) {
        return '—';
      }
    }

    function Ring({ value }) {
      const safe = Math.max(0, Math.min(100, Number(value) || 0));
      return h('div', { className: 'pp-ring', style: { '--pp-value': `${safe}%` } }, h('b', null, `${Math.round(safe)}%`));
    }

    function Scope({ project }) {
      return h('div', { className: 'pp-scope' }, [
        h('div', { className: 'pp-scope-box', key: 'in' }, [
          h('h4', { key: 'h' }, '范围之内 / IN'),
          h('div', { className: 'pp-chips', key: 'c' }, (project.scope.in || []).map((item, index) =>
            h('span', { key: `in-${index}`, className: 'pp-chip in' }, item))),
        ]),
        h('div', { className: 'pp-scope-box', key: 'out' }, [
          h('h4', { key: 'h' }, '明确不做 / OUT'),
          h('div', { className: 'pp-chips', key: 'c' }, (project.scope.out || []).map((item, index) =>
            h('span', { key: `out-${index}`, className: 'pp-chip out' }, item))),
        ]),
      ]);
    }

    function ScopeEditor({ project, onCancel, onSave, busy }) {
      const [mission, setMission] = useState(project.mission || '');
      const [inText, setInText] = useState((project.scope.in || []).join('\n'));
      const [outText, setOutText] = useState((project.scope.out || []).join('\n'));
      const save = () => {
        onSave({
          mission,
          scope: {
            in: inText.split('\n').map((item) => item.trim()).filter(Boolean),
            out: outText.split('\n').map((item) => item.trim()).filter(Boolean),
          },
        });
      };
      return h('div', { className: 'pp-edit' }, [
        h('div', { key: 'title', style: { fontSize: '13px', fontWeight: 750 } }, '编辑目标与范围'),
        h('label', { key: 'ml' }, '使命 / Mission'),
        h('input', { key: 'mi', value: mission, onChange: (event) => setMission(event.target.value) }),
        h('label', { key: 'il' }, '范围之内（每行一条）'),
        h('textarea', { key: 'ii', value: inText, onChange: (event) => setInText(event.target.value) }),
        h('label', { key: 'ol' }, '明确不做（每行一条）'),
        h('textarea', { key: 'oi', value: outText, onChange: (event) => setOutText(event.target.value) }),
        h('div', { key: 'actions', className: 'pp-edit-actions' }, [
          h('button', { key: 'cancel', className: 'pp-btn', onClick: onCancel }, '取消'),
          h('button', { key: 'save', className: 'pp-btn primary', disabled: busy, onClick: save }, busy ? '保存中…' : '保存'),
        ]),
      ]);
    }

    function LayerCard({ layer, tasks, onTaskStatus, onAddTask, onLayerPatch, busy }) {
      const [adding, setAdding] = useState(false);
      const [title, setTitle] = useState('');
      const codeColor = {
        L1: '#ef4444',
        L2: '#0f766e',
        L3: '#7c3aed',
        L4: '#2563eb',
        L5: '#b45309',
      }[layer.id] || '#334155';
      const submit = () => {
        const text = title.trim();
        if (!text) return;
        onAddTask(layer.id, text);
        setTitle('');
        setAdding(false);
      };
      return h('article', { className: 'pp-card' }, [
        h('div', { key: 'head', className: 'pp-card-head' }, [
          h('div', { key: 'title', className: 'pp-card-title' }, [
            h('span', { key: 'code', className: 'pp-layer-code', style: { background: codeColor } }, layer.id),
            h('h3', { key: 'name' }, layer.name),
          ]),
          h('span', { key: 'stage', className: 'pp-stage' }, STAGE_LABEL[layer.stage] || layer.stage),
        ]),
        h('p', { key: 'goal', className: 'pp-goal' }, layer.goal),
        h('div', { key: 'progress', className: 'pp-progress' }, [
          h('div', { key: 'track', className: 'pp-track' }, h('div', { className: 'pp-fill', style: { width: `${layer.progress}%`, background: codeColor } })),
          h('span', { key: 'pct', className: 'pp-pct' }, `${layer.progress}%`),
        ]),
        h('div', { key: 'controls', className: 'pp-layer-controls' }, [
          h('button', {
            key: 'minus',
            className: 'pp-mini',
            disabled: busy || layer.progress <= 0,
            onClick: () => onLayerPatch(layer.id, { progress: Math.max(0, layer.progress - 5) }),
          }, '−5%'),
          h('button', {
            key: 'plus',
            className: 'pp-mini',
            disabled: busy || layer.progress >= 100,
            onClick: () => onLayerPatch(layer.id, { progress: Math.min(100, layer.progress + 5) }),
          }, '+5%'),
          h('select', {
            key: 'stage',
            className: 'pp-stage-select',
            value: layer.stage,
            disabled: busy,
            onChange: (event) => onLayerPatch(layer.id, { stage: event.target.value }),
          }, Object.keys(STAGE_LABEL).map((stage) => h('option', { key: stage, value: stage }, STAGE_LABEL[stage]))),
        ]),
        h('div', { key: 'next', className: 'pp-next' }, `下一里程碑：${layer.nextMilestone || '未设置'}`),
        h('div', { key: 'mlabel', className: 'pp-section-label' }, '里程碑'),
        h('div', { key: 'milestones', className: 'pp-milestones' }, (layer.milestones || []).map((milestone) =>
          h('div', { key: milestone.id, className: 'pp-milestone' }, [
            h('span', { key: 'dot', className: `pp-mdot ${milestone.status}` }),
            h('span', { key: 'text', className: 'pp-mtext' }, [
              h('b', { key: 'title' }, milestone.title),
              h('span', { key: 'status' }, ` · ${MILESTONE_LABEL[milestone.status] || milestone.status}`),
            ]),
          ]))),
        h('div', { key: 'tlabel', className: 'pp-section-label' }, '任务'),
        h('div', { key: 'tasks', className: 'pp-tasks' }, (tasks || []).length === 0
          ? h('div', { className: 'pp-empty' }, '暂无任务')
          : tasks.map((task) => h('div', { key: task.id, className: 'pp-task' }, [
              h('select', {
                key: 'status',
                value: task.status,
                disabled: busy,
                onChange: (event) => onTaskStatus(task.id, event.target.value),
              }, Object.keys(TASK_LABEL).map((status) => h('option', { key: status, value: status }, TASK_LABEL[status]))),
              h('span', { key: 'title', className: `pp-task-title ${task.status === 'done' ? 'done' : ''}`, title: task.title }, task.title),
            ]))),
        adding
          ? h('div', { key: 'add', className: 'pp-add' }, [
              h('input', {
                key: 'input',
                autoFocus: true,
                value: title,
                placeholder: '任务标题，Enter 保存',
                onChange: (event) => setTitle(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') submit();
                  if (event.key === 'Escape') setAdding(false);
                },
              }),
              h('button', { key: 'save', className: 'pp-btn primary', onClick: submit }, '加'),
            ])
          : h('button', {
              key: 'addbtn',
              className: 'pp-btn',
              style: { alignSelf: 'flex-start', marginTop: '2px' },
              onClick: () => setAdding(true),
            }, '＋ 新任务'),
      ]);
    }

    function Activity({ items }) {
      return h('div', { className: 'pp-activity' }, [
        h('h4', { key: 'h' }, '最近活动'),
        (items || []).length === 0
          ? h('div', { key: 'empty', className: 'pp-empty' }, '暂无活动')
          : items.slice(0, 8).map((item) => h('div', { key: item.id, className: 'pp-act' }, [
              h('time', { key: 't' }, formatTime(item.at)),
              h('span', { key: 'd' }, `${item.actor} · ${item.detail}`),
            ])),
      ]);
    }

    function RootPanel() {
      const [state, setState] = useState(null);
      const [error, setError] = useState('');
      const [busy, setBusy] = useState(false);
      const [editing, setEditing] = useState(false);

      const load = useCallback(async () => {
        try {
          const next = await request('/state');
          setState(next);
          setError('');
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }, []);

      useEffect(() => {
        let alive = true;
        const tick = async () => {
          if (!alive) return;
          try {
            const next = await request('/state');
            if (alive) {
              setState(next);
              setError('');
            }
          } catch (err) {
            if (alive) setError(err instanceof Error ? err.message : String(err));
          }
        };
        tick();
        const timer = setInterval(tick, 3000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, []);

      const tasksByLayer = useMemo(() => {
        const map = {};
        for (const task of state?.tasks || []) {
          if (!map[task.layerId]) map[task.layerId] = [];
          map[task.layerId].push(task);
        }
        return map;
      }, [state]);

      const updateTaskStatus = async (taskId, status) => {
        setBusy(true);
        try {
          await request(`/tasks/${encodeURIComponent(taskId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          });
          await load();
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setBusy(false);
        }
      };

      const addTask = async (layerId, title) => {
        setBusy(true);
        try {
          await request('/tasks', {
            method: 'POST',
            body: JSON.stringify({ layerId, title, priority: 'P2' }),
          });
          await load();
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setBusy(false);
        }
      };

      const updateLayer = async (layerId, patch) => {
        setBusy(true);
        try {
          await request(`/layers/${encodeURIComponent(layerId)}`, {
            method: 'PATCH',
            body: JSON.stringify(patch),
          });
          await load();
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setBusy(false);
        }
      };

      const saveScope = async (patch) => {
        setBusy(true);
        try {
          await request('/project', { method: 'PATCH', body: JSON.stringify(patch) });
          setEditing(false);
          await load();
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setBusy(false);
        }
      };

      if (!state) {
        return h('div', { className: 'pp-root' }, [
          h('style', { key: 'css', dangerouslySetInnerHTML: { __html: CSS } }),
          h('div', { key: 'loading', className: 'pp-loading' }, error || '正在读取项目进度…'),
        ]);
      }

      const project = state.project;
      return h('div', { className: 'pp-root' }, [
        h('style', { key: 'css', dangerouslySetInnerHTML: { __html: CSS } }),
        h('div', { key: 'shell', className: 'pp-shell' }, [
          h('div', { key: 'top', className: 'pp-top' }, [
            h('div', { key: 'left' }, [
              h('div', { key: 'eyebrow', className: 'pp-eyebrow' }, 'Five-Layer Protocol Stack'),
              h('div', { key: 'title', className: 'pp-title' }, project.name),
              h('div', { key: 'mission', className: 'pp-mission' }, project.mission),
              h('div', { key: 'meta', className: 'pp-meta' }, [
                h('span', { key: 'updated' }, `最近同步：${formatTime(state.updatedAt)}`),
                h('span', { key: 'target' }, `目标：${project.targetDate || '未设置'}`),
                h('span', { key: 'tasks' }, `任务：${state.summary.tasksByStatus.done}/${state.summary.tasks} 完成`),
              ]),
            ]),
            h('div', { key: 'right', className: 'pp-top-right' }, [
              h(Ring, { key: 'ring', value: project.overallProgress }),
              h('div', { key: 'live', className: 'pp-live' }, [h('span', { key: 'dot', className: 'pp-dot' }), '每 3 秒同步']),
              h('div', { key: 'actions', className: 'pp-actions' }, [
                h('button', { key: 'refresh', className: 'pp-btn', onClick: load }, '刷新'),
                h('button', { key: 'edit', className: 'pp-btn primary', onClick: () => setEditing((value) => !value) }, editing ? '收起编辑' : '编辑范围'),
              ]),
            ]),
          ]),
          error ? h('div', { key: 'error', className: 'pp-error' }, error) : null,
          editing ? h(ScopeEditor, {
            key: 'editor',
            project,
            busy,
            onCancel: () => setEditing(false),
            onSave: saveScope,
          }) : null,
          h(Scope, { key: 'scope', project }),
          h('div', { key: 'grid', className: 'pp-grid' },
            state.layers.map((layer) => h(LayerCard, {
              key: layer.id,
              layer,
              tasks: tasksByLayer[layer.id] || [],
              busy,
              onTaskStatus: updateTaskStatus,
              onAddTask: addTask,
              onLayerPatch: updateLayer,
            }))),
          h(Activity, { key: 'activity', items: state.activity }),
        ]),
      ]);
    }

    function NavIcon() {
      return h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' }, [
        h('path', { key: 'p1', d: 'M4 19V5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('path', { key: 'p2', d: 'M4 19h16', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('path', { key: 'p3', d: 'M7 16l4-5 3 3 5-7', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      ]);
    }

    function apply(ctx) {
      const openPanel = () => {
        try {
          ctx.layout.selectPanel('project-progress');
        } catch (_error) {
          // best effort
        }
      };
      ctx.effect(() => ctx.locale.register(NS, {
        zh: { title: '项目进度', open: '项目进度' },
        en: { title: 'Project Progress', open: 'Project Progress' },
      }), 'project-progress: locale');
      let t = (key) => key;
      try {
        const bound = ctx.locale.bind(NS);
        if (typeof bound === 'function') t = bound;
      } catch (_error) {
        // locale is best-effort
      }
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'project-progress',
        locale: NS,
        inject: () => ({ openPanel }),
      }, RootPanel));
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'project-progress',
        order: 44,
        locale: NS,
        label: () => t('open'),
      }, NavIcon));
    }

    return { inject: ['slots', 'locale', 'layout'], apply };
  },
});
