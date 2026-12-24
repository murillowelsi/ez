/**
 * Vercel Serverless Function: GET /api/youtube-latest
 *
 * Finds the newest video of the coach's channel server-side and returns a small
 * JSON payload for the public site:
 *   { video: { id, title, publishedAt, thumbnail } }
 *
 * Two public sources, because the RSS feed has spells of answering 404/503 to everyone:
 *   1. the RSS feed (small and fast);
 *   2. the playlist page YouTube keeps with the channel's videos, plus oEmbed for the title.
 * Both read the "UULF" playlist: full videos, newest first, without Shorts (the site's frame is 16:9).
 *
 * - No API keys or secrets: everything read here is public.
 * - Only allow-listed channel IDs are fetched, so this is not an open proxy.
 * - Responses are cached on the Vercel CDN (s-maxage + stale-while-revalidate),
 *   so YouTube is hit at most a few times per hour.
 *
 * Optional query: ?channel_id=<id> (must be in ALLOWED_CHANNEL_IDS).
 */

export const DEFAULT_CHANNEL_ID = 'UCfraTOODwkSAJSWz1R47g_g';
const ALLOWED_CHANNEL_IDS = new Set([DEFAULT_CHANNEL_ID]);

const FEED_URL = 'https://www.youtube.com/feeds/videos.xml?playlist_id=';
const PLAYLIST_URL = 'https://www.youtube.com/playlist?list=';
const OEMBED_URL = 'https://www.youtube.com/oembed?format=json&url=';
const FEED_TIMEOUT_MS = 2000;
const PAGE_TIMEOUT_MS = 5000;
/** Rounds over both sources before giving up */
export const UPSTREAM_ATTEMPTS = 2;
const RETRY_DELAY_MS = 400;

/** UCxxxx (channel) -> UULFxxxx (playlist with its full videos) */
export const videosPlaylistId = (channelId) => channelId.replace(/^UC/, 'UULF');

// CDN: fresh for 15 min, then serve stale for up to 1 day while revalidating.
// stale-if-error: if a revalidation fails, keep serving the last good answer for up to 7 days.
const CACHE_OK = 'public, max-age=0, s-maxage=900, stale-while-revalidate=86400, stale-if-error=604800';
// Never cache a failure: the next visitor should try again (the browser keeps its last good video).
const CACHE_ERROR = 'no-store';

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

const decodeXml = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

const firstTag = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return m ? decodeXml(m[1]) : '';
};

/** Parse the latest entry of a YouTube Atom feed. Returns null when none is usable. */
export function parseLatestVideo(xml) {
  const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entry) return null;
  const body = entry[1];

  const id = firstTag(body, 'yt:videoId');
  if (!VIDEO_ID_RE.test(id)) return null;

  const thumbMatch = body.match(/<media:thumbnail[^>]*\surl="([^"]+)"/);
  const thumbnail =
    thumbMatch && /^https:\/\/i\d?\.ytimg\.com\//.test(thumbMatch[1])
      ? thumbMatch[1]
      : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id,
    title: firstTag(body, 'title'),
    publishedAt: firstTag(body, 'published'),
    thumbnail,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(fetchImpl, url, timeout, headers) {
  const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`Upstream status ${res.status}`);
  return res.text();
}

async function fromFeed(playlistId, fetchImpl) {
  const xml = await get(fetchImpl, FEED_URL + playlistId, FEED_TIMEOUT_MS, {
    Accept: 'application/atom+xml, application/xml;q=0.9',
  });
  const video = parseLatestVideo(xml);
  if (!video) throw new Error('No usable entry in feed');
  return video;
}

/** First video linked from the playlist page. The link carries the playlist id, so nothing else on the page matches. */
export function parsePlaylistPage(html, playlistId) {
  const m = html.match(new RegExp(`watch\\?v=([A-Za-z0-9_-]{11})(?:\\\\u0026|&amp;|&)list=${playlistId}`));
  return m ? m[1] : null;
}

async function fromPlaylistPage(playlistId, fetchImpl) {
  const html = await get(fetchImpl, PLAYLIST_URL + playlistId, PAGE_TIMEOUT_MS, { 'Accept-Language': 'en' });
  const id = parsePlaylistPage(html, playlistId);
  if (!id) throw new Error('No video in playlist page');

  // The title is a nicety: without it the video still shows
  let title = '';
  try {
    const watchUrl = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    title = String(JSON.parse(await get(fetchImpl, OEMBED_URL + watchUrl, FEED_TIMEOUT_MS)).title ?? '').trim();
  } catch (err) {
    console.warn('youtube-latest: no title from oEmbed:', err);
  }
  return { id, title, publishedAt: '', thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
}

/** Newest video from the first source that answers, going over them again once. Returns a video or throws. */
export async function fetchLatestVideo(channelId, fetchImpl = fetch) {
  const playlistId = videosPlaylistId(channelId);
  let lastError;
  for (let attempt = 0; attempt < UPSTREAM_ATTEMPTS; attempt++) {
    if (attempt > 0) await sleep(RETRY_DELAY_MS);
    for (const source of [fromFeed, fromPlaylistPage]) {
      try {
        return await source(playlistId, fetchImpl);
      } catch (err) {
        lastError = err;
      }
    }
  }
  throw lastError;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const channelId = (req.query && req.query.channel_id) || DEFAULT_CHANNEL_ID;
  if (typeof channelId !== 'string' || !ALLOWED_CHANNEL_IDS.has(channelId)) {
    return res.status(400).json({ error: 'Channel not allowed' });
  }

  try {
    const video = await fetchLatestVideo(channelId);

    res.setHeader('Cache-Control', CACHE_OK);
    return res.status(200).json({ video });
  } catch (err) {
    console.error('youtube-latest error:', err);
    res.setHeader('Cache-Control', CACHE_ERROR);
    return res.status(502).json({ error: 'Feed unavailable' });
  }
}
