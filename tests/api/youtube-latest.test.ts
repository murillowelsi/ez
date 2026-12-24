import { describe, expect, it, vi } from "vitest";
import { fetchLatestVideo, parseLatestVideo, parsePlaylistPage, UPSTREAM_ATTEMPTS, videosPlaylistId } from "../../api/youtube-latest.js";

const FEED = `<?xml version="1.0"?><feed>
<entry><yt:videoId>abcdefghijk</yt:videoId><title>Treino &amp; prova</title>
<published>2026-11-10T10:00:00+00:00</published>
<media:thumbnail url="https://i1.ytimg.com/vi/abcdefghijk/hqdefault.jpg" width="480" height="360"/></entry>
</feed>`;

const ok = (body: string) => ({ ok: true, status: 200, text: async () => body });
const fail = (status: number) => ({ ok: false, status, text: async () => "" });

describe("youtube-latest", () => {
  it("parses the newest entry", () => {
    expect(parseLatestVideo(FEED)).toEqual({
      id: "abcdefghijk",
      title: "Treino & prova",
      publishedAt: "2026-11-10T10:00:00+00:00",
      thumbnail: "https://i1.ytimg.com/vi/abcdefghijk/hqdefault.jpg",
    });
  });

  it("reads the playlist with the channel's full videos", () => {
    expect(videosPlaylistId("UCabc")).toBe("UULFabc");
  });

  it("takes the first video of the right playlist from the page", () => {
    const html = String.raw`"/watch?v=otherother1\u0026list=PLx" "/watch?v=newestvideo\u0026list=UULFabc\u0026index=1" "/watch?v=oldervideo1\u0026list=UULFabc"`;
    expect(parsePlaylistPage(html, "UULFabc")).toBe("newestvideo");
    expect(parsePlaylistPage("<html></html>", "UULFabc")).toBeNull();
  });

  it("uses only the feed when it answers", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok(FEED));
    await expect(fetchLatestVideo("UCabc", fetchImpl)).resolves.toMatchObject({ id: "abcdefghijk" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("falls back to the playlist page and oEmbed when the feed is down", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes("/feeds/")) return fail(503);
      if (url.includes("/oembed")) return ok('{"title":"Treino de corrida "}');
      return ok('"/watch?v=newestvideo&list=UULFabc"');
    });
    await expect(fetchLatestVideo("UCabc", fetchImpl as never)).resolves.toMatchObject({ id: "newestvideo", title: "Treino de corrida" });
  });

  it("still returns the video when the title is unavailable", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = vi.fn(async (url: string) => (url.includes("/playlist") ? ok('"/watch?v=newestvideo&list=UULFabc"') : fail(503)));
    await expect(fetchLatestVideo("UCabc", fetchImpl as never)).resolves.toMatchObject({ id: "newestvideo", title: "" });
  });

  it("gives up after trying both sources in every round", async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn().mockResolvedValue(fail(404));
    const assertion = expect(fetchLatestVideo("UCabc", fetchImpl)).rejects.toThrow("Upstream status 404");
    await vi.runAllTimersAsync();
    await assertion;
    expect(fetchImpl).toHaveBeenCalledTimes(UPSTREAM_ATTEMPTS * 2);
    vi.useRealTimers();
  });
});
