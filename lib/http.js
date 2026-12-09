import { ApiError } from './model.js';
import {
  addTask,
  getState,
  resetState,
  updateLayer,
  updateMilestone,
  updateProject,
  updateTask,
} from './service.js';

export const ROUTE_PREFIX = '/project-progress';
export const API_PREFIX = `${ROUTE_PREFIX}/api`;
const WRITE_HEADER = 'x-project-progress';
const MAX_BODY_BYTES = 512 * 1024;
const VERSION = '0.1.0';

const STATUS_BY_CODE = {
  invalid_argument: 400,
  not_found: 404,
  forbidden: 403,
  conflict: 409,
  INTERNAL: 500,
};

function sendJson(response, status, value) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': 'same-origin',
  });
  response.end(body);
}

async function readBody(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return undefined;
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new ApiError('invalid_argument', '请求体过大');
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (text === '') return {};
  try {
    return JSON.parse(text);
  } catch (_error) {
    throw new ApiError('invalid_argument', '请求体必须是 JSON');
  }
}

function buildRoutes() {
  return [
    {
      method: 'GET',
      pattern: /^\/health$/,
      handler: ({ store }) => ({ ok: true, version: VERSION, dataDir: store.dataDir }),
    },
    {
      method: 'GET',
      pattern: /^\/state$/,
      handler: async ({ store }) => getState(store),
    },
    {
      method: 'PATCH',
      pattern: /^\/project$/,
      handler: async ({ store, body, operator }) => updateProject(store, body, operator),
    },
    {
      method: 'PATCH',
      pattern: /^\/layers\/([^/]+)$/,
      handler: async ({ store, params, body, operator }) => updateLayer(store, decodeURIComponent(params[0]), body, operator),
    },
    {
      method: 'PATCH',
      pattern: /^\/layers\/([^/]+)\/milestones\/([^/]+)$/,
      handler: async ({ store, params, body, operator }) => updateMilestone(
        store,
        decodeURIComponent(params[0]),
        decodeURIComponent(params[1]),
        body,
        operator,
      ),
    },
    {
      method: 'POST',
      pattern: /^\/tasks$/,
      handler: async ({ store, body, operator }) => addTask(store, body, operator),
    },
    {
      method: 'PATCH',
      pattern: /^\/tasks\/([^/]+)$/,
      handler: async ({ store, params, body, operator }) => updateTask(store, decodeURIComponent(params[0]), body, operator),
    },
    {
      method: 'POST',
      pattern: /^\/reset$/,
      handler: async ({ store, body, operator }) => {
        if (body?.confirm !== true) throw new ApiError('invalid_argument', 'reset 需要 confirm:true');
        return resetState(store, operator);
      },
    },
  ];
}

async function handleRequest(routes, store, request, response) {
  const method = (request.method ?? 'GET').toUpperCase();
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const path = url.pathname.startsWith(API_PREFIX)
    ? url.pathname.slice(API_PREFIX.length) || '/'
    : url.pathname;

  if (method === 'OPTIONS') {
    response.writeHead(204, {
      'access-control-allow-origin': 'same-origin',
      'access-control-allow-methods': 'GET,PATCH,POST,OPTIONS',
      'access-control-allow-headers': `content-type,${WRITE_HEADER}`,
    });
    response.end();
    return;
  }

  if (method !== 'GET' && method !== 'HEAD' && request.headers[WRITE_HEADER] !== '1') {
    sendJson(response, 403, { ok: false, code: 'forbidden', error: `写操作需要 ${WRITE_HEADER}: 1` });
    return;
  }

  const body = await readBody(request);
  const operator = typeof request.headers['x-project-progress-operator'] === 'string'
    ? request.headers['x-project-progress-operator']
    : 'agent';

  for (const route of routes) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;
    const result = await route.handler({ store, request, params: match.slice(1), query: url.searchParams, body, operator });
    sendJson(response, route.status ?? 200, result);
    return;
  }
  sendJson(response, 404, { ok: false, code: 'not_found', error: `未知接口：${method} ${url.pathname}` });
}

export function createHttpApi(ctx, store, log = () => {}) {
  const routes = buildRoutes();
  let dispose = null;
  let timer = null;
  let disposed = false;

  const handler = (request, response) => {
    handleRequest(routes, store, request, response).catch((error) => {
      const code = error instanceof ApiError ? error.code : 'INTERNAL';
      if (code === 'INTERNAL') log('request failed:', error);
      if (!response.headersSent) {
        sendJson(response, STATUS_BY_CODE[code] ?? 500, {
          ok: false,
          code,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    });
  };

  const register = (attempt) => {
    if (disposed || typeof ctx?.webServer?.register !== 'function') return;
    try {
      dispose = ctx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler });
    } catch (error) {
      if (attempt < 8) {
        timer = setTimeout(() => {
          timer = null;
          register(attempt + 1);
        }, 250 * attempt);
      } else {
        log('failed to register HTTP routes:', error);
      }
    }
  };

  register(1);
  return {
    dispose() {
      disposed = true;
      if (timer !== null) clearTimeout(timer);
      if (typeof dispose === 'function') dispose();
    },
  };
}
