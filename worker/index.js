// Worker entry: /api/* goes to the API; everything else is the static app in /public.
import { handleApi } from './api.js';

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/')) return handleApi(request, env, path.slice(5));
    return env.ASSETS.fetch(request);
  }
};
