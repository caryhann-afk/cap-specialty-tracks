// Cloudflare Pages Function for /api/* (the pages.dev site). Same code as the Worker; KV bound as SYNC in Pages settings.
import { handleApi } from '../../worker/api.js';
export const onRequest = ({ request, env, params }) => handleApi(request, env, [].concat(params.path || []).join('/'));
