/**
 * Intervals.icu client (https://intervals.icu/api-docs.html) for one athlete's OAuth token.
 * Needs INTERVALS_CLIENT_ID, INTERVALS_CLIENT_SECRET and INTERVALS_REDIRECT_URI.
 */

const HOST = () => process.env.INTERVALS_HOST || 'https://intervals.icu';
const REQUIRED = ['CALENDAR:WRITE', 'SETTINGS:READ'];
// Optional: without it the workouts still go out, they are just not ticked off by themselves
const ACTIVITIES = 'ACTIVITY:READ';
const SCOPE = [...REQUIRED, ACTIVITIES].join(',');

export const isConfigured = () =>
  !!(process.env.INTERVALS_CLIENT_ID && process.env.INTERVALS_CLIENT_SECRET && process.env.INTERVALS_REDIRECT_URI);

// Intervals.icu allows about 10 calls a second per IP: the calls of this instance queue up under that
const GAP_MS = 125;
const RETRIES = 3;
const MAX_WAIT_MS = 10000;
let nextAt = 0;

const turn = () => {
  const now = Date.now();
  const at = Math.max(now, nextAt);
  nextAt = at + GAP_MS;
  return new Promise((resolve) => setTimeout(resolve, at - now));
};

/** fetch, in turn. A 429 holds the whole queue back and is tried again */
async function send(url, init, timeout) {
  for (let attempt = 0; ; attempt++) {
    await turn();
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
    if (res.status !== 429 || attempt === RETRIES) return res;
    const after = res.headers.get('retry-after');
    const wait = /^\d+$/.test(after) ? after * 1000 : 1000 * 2 ** attempt;
    if (wait > MAX_WAIT_MS) return res;
    nextAt = Math.max(nextAt, Date.now() + wait);
  }
}

/** WRITE includes READ */
const has = (granted, scope) => {
  const given = new Set(String(granted).split(/[\s,]+/));
  return given.has(scope) || given.has(scope.replace(':READ', ':WRITE'));
};

/** What EZ can't do without and the athlete left out */
const missingScopes = (granted) => (typeof granted === 'string' ? REQUIRED.filter((s) => !has(granted, s)) : []);

/** The athlete took the access back, or the token was replaced */
export class Unauthorized extends Error {}

export const authorizeUrl = (state) =>
  `${HOST()}/oauth/authorize?${new URLSearchParams({
    client_id: process.env.INTERVALS_CLIENT_ID,
    redirect_uri: process.env.INTERVALS_REDIRECT_URI,
    scope: SCOPE,
    state,
  })}`;

/** Returns the token, the needed permissions the athlete left out and whether activities may be read */
export async function exchangeCode(code) {
  const res = await send(`${HOST()}/api/oauth/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.INTERVALS_CLIENT_ID,
      client_secret: process.env.INTERVALS_CLIENT_SECRET,
      code,
    }),
  }, 15000);
  if (res.status === 429) throw new Error('intervals 429');
  if (!res.ok) throw new Unauthorized();
  const { access_token: token, scope } = await res.json();
  if (typeof token !== 'string' || !token) throw new Unauthorized();
  return { token, missing: missingScopes(scope), activities: typeof scope === 'string' && has(scope, ACTIVITIES) };
}

async function call(token, path, method = 'GET', body) {
  const res = await send(`${HOST()}/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body),
  }, 20000);
  if (res.status === 401 || res.status === 403) throw new Unauthorized();
  if (!res.ok) throw new Error(`intervals ${res.status}`);
  return res;
}

const BRANDS = {
  Garmin: 'icu_garmin_upload_workouts',
  Suunto: 'suunto_upload_workouts',
  Coros: 'coros_upload_workouts',
  Wahoo: 'wahoo_upload_workouts',
  Amazfit: 'zepp_upload_workouts',
  Huawei: 'huawei_upload_workouts',
  Zwift: 'zwift_upload_workouts',
};

/** Which watches get the planned workouts, and the threshold heart rate of each sport */
export async function getAccount(token) {
  const athlete = await (await call(token, '/athlete/0')).json();
  const lthrOf = (type) => (athlete.sportSettings || []).find((s) => (s.types || []).includes(type))?.lthr || null;
  return {
    icuId: athlete.id ? String(athlete.id) : null,
    devices: Object.keys(BRANDS).filter((name) => athlete[BRANDS[name]] === true),
    lthr: { running: lthrOf('Run'), cycling: lthrOf('Ride'), swimming: lthrOf('Swim') },
  };
}

export const saveEvents = (token, events) =>
  call(token, '/athlete/0/events/bulk?upsert=true&upsertOnUid=false&updatePlanApplied=false', 'POST', events);

export const deleteEvents = (token, externalIds) =>
  call(token, '/athlete/0/events/bulk-delete', 'PUT', externalIds.map((external_id) => ({ external_id })));

const between = (oldest, newest) => new URLSearchParams({ oldest, newest });

export const listActivities = async (token, oldest, newest) =>
  (await call(token, `/athlete/0/activities?${between(oldest, newest)}`)).json();

export const listEvents = async (token, oldest, newest) =>
  (await call(token, `/athlete/0/events?${between(oldest, newest)}`)).json();

export const revoke = (token) => call(token, '/disconnect-app', 'DELETE');
