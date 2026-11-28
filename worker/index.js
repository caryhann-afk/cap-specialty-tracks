// Worker entry: /api/sync/<code> goes to the sync API; everything else is the static app in /public.
import { handleSync } from './sync.js';

export default {
  async fetch(request, env) {
    const m = new URL(request.url).pathname.match(/^\/api\/sync\/([^/]+)\/?$/);
    if (m) return handleSync(request, env, decodeURIComponent(m[1]));
    return env.ASSETS.fetch(request);
  }
};
