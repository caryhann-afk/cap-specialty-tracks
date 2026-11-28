// Cloudflare Pages Function for /api/sync/<code> (used when the app is hosted on Pages).
// Same code as the Worker version; the KV namespace is bound in the Pages project settings as SYNC.
import { handleSync } from '../../../worker/sync.js';
export const onRequest = ({ request, env, params }) => handleSync(request, env, params.key);
