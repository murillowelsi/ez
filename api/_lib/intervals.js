/**
 * Intervals.icu client (https://intervals.icu/api-docs.html) for one athlete's OAuth token.
 * Needs INTERVALS_CLIENT_ID, INTERVALS_CLIENT_SECRET and INTERVALS_REDIRECT_URI.
 */

const HOST = () => process.env.INTERVALS_HOST || 'https://intervals.icu';
const SCOPE = 'CALENDAR:WRITE,SETTINGS:READ';

export const isConfigured = () =>
  !!(process.env.INTERVALS_CLIENT_ID && process.env.INTERVALS_CLIENT_SECRET && process.env.INTERVALS_REDIRECT_URI);

/** The athlete took the access back, or the token was replaced */
export class Unauthorized extends Error {}

export const authorizeUrl = (state) =>
  `${HOST()}/oauth/authorize?${new URLSearchParams({
    client_id: process.env.INTERVALS_CLIENT_ID,
    redirect_uri: process.env.INTERVALS_REDIRECT_URI,
    scope: SCOPE,
    state,
  })}`;

export async function exchangeCode(code) {
  const res = await fetch(`${HOST()}/api/oauth/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.INTERVALS_CLIENT_ID,
      client_secret: process.env.INTERVALS_CLIENT_SECRET,
      code,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Unauthorized();
  const { access_token: token } = await res.json();
  if (typeof token !== 'string' || !token) throw new Unauthorized();
  return token;
}

async function call(token, path, method = 'GET', body) {
  const res = await fetch(`${HOST()}/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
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
    devices: Object.keys(BRANDS).filter((name) => athlete[BRANDS[name]] === true),
    lthr: { running: lthrOf('Run'), cycling: lthrOf('Ride'), swimming: lthrOf('Swim') },
  };
}

export const saveEvents = (token, events) =>
  call(token, '/athlete/0/events/bulk?upsert=true&upsertOnUid=false&updatePlanApplied=false', 'POST', events);

export const deleteEvents = (token, externalIds) =>
  call(token, '/athlete/0/events/bulk-delete', 'PUT', externalIds.map((external_id) => ({ external_id })));

export const revoke = (token) => call(token, '/disconnect-app', 'DELETE');
