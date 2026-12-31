// The only place Boxity's addresses and this game's hosting details come from (docs.bloxity.io
// "Environments"). Boxity hosting injects BLOXITY_* on every deploy (prod, stage or local); the prod
// addresses below are used only when one is missing. Never write a Boxity host anywhere else.

const env = process.env;
const url = (v, d) => String(v || d).replace(/\/+$/, '');

export const BLOXITY = {
  env: env.BLOXITY_ENV || 'prod',
  apiUrl: url(env.BLOXITY_API_URL, 'https://api.bloxity.io'),
  playUrl: url(env.BLOXITY_MATCHMAKER_URL, 'https://play.bloxity.io'),
  portalUrl: url(env.BLOXITY_PORTAL_URL, 'https://bloxity.io'),
  staticUrl: url(env.BLOXITY_STATIC_URL, 'https://static.bloxity.io'),
};

export const GAME_SLUG = env.BLOXITY_GAME_SLUG || env.GAME_SLUG || 'jump-to-steal-scp-monsters';
export const GAME_ID = env.BLOXITY_GAME_ID || '';
export const REPORT_TOKEN = env.BLOXITY_REPORT_TOKEN || '';
// on Boxity hosting (both are injected there); in local development nothing is sent to Boxity
export const HOSTED = !!(GAME_ID && REPORT_TOKEN);

// POST {apiUrl}/v1/<area>/hosted/{GAME_ID}/<call> as this game's server. Resolves to the answer's JSON;
// throws with .status when Boxity refuses it.
export async function hostedPost(area, call, body) {
  const res = await fetch(`${BLOXITY.apiUrl}/v1/${area}/hosted/${encodeURIComponent(GAME_ID)}/${call}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REPORT_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(env.BLOXITY_GAME_SLUG ? { gameSlug: GAME_SLUG, ...body } : body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw Object.assign(new Error(`${area}/${call} answered HTTP ${res.status}`), { status: res.status });
  return res.json().catch(() => ({}));
}

// Runs fn now and again every 30 s until it works; for good after a 401 / 403 (a dev-channel server on
// prod is refused: said once). onDone() when it worked.
export function untilItWorks(name, fn, onDone) {
  let timer = null, stopped = false;
  const go = async () => {
    try {
      await fn();
      if (!stopped) onDone?.();
    } catch (err) {
      if (err.status === 401 || err.status === 403) { console.warn(`[${name}] refused (HTTP ${err.status}): off on this server`); return; }
      console.warn(`[${name}] ${err.message}, trying again in 30 s`);
      if (!stopped) { timer = setTimeout(go, 30_000); timer.unref?.(); }
    }
  };
  go();
  return () => { stopped = true; clearTimeout(timer); };
}
