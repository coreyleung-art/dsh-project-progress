import { createHttpApi } from './lib/http.js';
import { getStore } from './lib/store.js';

export const inject = ['webServer'];

const log = (...args) => console.warn('[project-progress]', ...args);

export function apply(ctx, config) {
  let api = null;
  try {
    const store = getStore(ctx, config);
    api = createHttpApi(ctx, store, log);
  } catch (error) {
    log('failed to initialize:', error instanceof Error ? error.message : String(error));
  }
  ctx.effect(() => () => {
    if (!api) return;
    try {
      api.dispose();
    } catch (error) {
      log('failed to dispose:', error instanceof Error ? error.message : String(error));
    }
  }, 'project-progress: http api + store');
}

export { createHttpApi, getStore };
