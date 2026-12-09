import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { normalizeDocument, nowIso } from './model.js';

const STORE_CACHE = new Map();

export function resolveDataDir(ctx, config = {}) {
  const envDir = typeof process.env.PROJECT_PROGRESS_DIR === 'string'
    ? process.env.PROJECT_PROGRESS_DIR.trim()
    : '';
  if (envDir) return path.resolve(envDir);

  const cfg = config && typeof config === 'object' ? config : {};
  if (typeof cfg.dataDir === 'string' && cfg.dataDir.trim()) {
    return path.resolve(cfg.dataDir.trim());
  }

  const profileDir = resolveProfileDir(ctx);
  if (profileDir) return path.join(path.resolve(profileDir), 'project-progress');
  return path.join(os.homedir(), '.dsh', 'project-progress');
}

function resolveProfileDir(ctx) {
  if (typeof ctx === 'string') return ctx;
  if (!ctx || typeof ctx !== 'object') return null;
  try {
    const profile = typeof ctx.get === 'function' ? ctx.get('profileContext') : undefined;
    if (profile && typeof profile.dir === 'string' && profile.dir.trim() !== '') return profile.dir;
  } catch (_error) {
    // profile service is optional
  }
  const fromEnv = typeof process.env.DSH_PROFILE_DIR === 'string'
    ? process.env.DSH_PROFILE_DIR.trim()
    : '';
  if (fromEnv !== '') return fromEnv;
  for (const candidate of [ctx.profileDir, ctx.profile?.dir, ctx.profilePath, ctx.baseDir, ctx.dir]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate;
  }
  return null;
}

function clone(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function isMissing(error) {
  return error && (error.code === 'ENOENT' || error.code === 'ENOTDIR');
}

export class Store {
  constructor(dataDir) {
    if (typeof dataDir !== 'string' || !dataDir.trim()) throw new TypeError('Store: dataDir required');
    this.dataDir = path.resolve(dataDir);
    this.file = path.join(this.dataDir, 'data.json');
    this.backupFile = path.join(this.dataDir, 'data.json.bak');
    this._cache = null;
    this._queue = Promise.resolve();
  }

  read() {
    return this._enqueue(async () => clone(await this._load()));
  }

  mutate(fn) {
    if (typeof fn !== 'function') throw new TypeError('Store.mutate: fn required');
    return this._enqueue(async () => {
      const current = await this._load();
      const draft = clone(current);
      const result = await fn(draft);
      const normalized = normalizeDocument(draft);
      normalized.updatedAt = nowIso();
      await this._persist(normalized);
      this._cache = normalized;
      return { result: clone(result), document: clone(normalized) };
    });
  }

  write(document) {
    return this._enqueue(async () => {
      const normalized = normalizeDocument(document);
      await this._persist(normalized);
      this._cache = normalized;
      return clone(normalized);
    });
  }

  async _load() {
    if (this._cache) return this._cache;
    try {
      const raw = await fs.readFile(this.file, 'utf8');
      this._cache = normalizeDocument(JSON.parse(raw));
    } catch (error) {
      if (!isMissing(error)) throw error;
      const seed = normalizeDocument({});
      await this._persist(seed);
      this._cache = seed;
    }
    return this._cache;
  }

  async _persist(document) {
    await fs.mkdir(this.dataDir, { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    const text = `${JSON.stringify(document, null, 2)}\n`;
    await fs.writeFile(temp, text, 'utf8');
    try {
      await fs.copyFile(this.file, this.backupFile);
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    await fs.rename(temp, this.file);
  }

  _enqueue(work) {
    const next = this._queue.then(work, work);
    this._queue = next.then(() => undefined, () => undefined);
    return next;
  }
}

export function getStore(ctx, config = {}) {
  const dataDir = resolveDataDir(ctx, config);
  if (!STORE_CACHE.has(dataDir)) STORE_CACHE.set(dataDir, new Store(dataDir));
  return STORE_CACHE.get(dataDir);
}

export function createInMemoryStore(seed) {
  let document = normalizeDocument(seed ?? {});
  return {
    async read() {
      return clone(document);
    },
    async write(next) {
      document = normalizeDocument(next);
      return clone(document);
    },
    async mutate(fn) {
      const draft = clone(document);
      const result = await fn(draft);
      document = normalizeDocument(draft);
      document.updatedAt = nowIso();
      return { result: clone(result), document: clone(document) };
    },
    get dataDir() {
      return ':memory:';
    },
  };
}
