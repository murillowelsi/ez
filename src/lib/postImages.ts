import type { WorkoutSummary } from "@/types/timeline";
import { sportKey, type SportKey } from "@/components/timeline/sport";
import { workoutCardModel } from "@/utils/workoutSummaryStats";
import { EZ_LETTERS } from "@/lib/ezLetters";

/** EZ brand gold (= --primary, #B5843C), drawn on canvas so it cannot read the CSS token */
const BRAND_GOLD = "#B5843C";

export type PostAspect = "original" | "4:5" | "1:1";

const ASPECT_RATIO: Record<Exclude<PostAspect, "original">, number> = { "4:5": 4 / 5, "1:1": 1 };
const MAX_WIDTH = 1440;
const QUALITY = 0.85;

export const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = src;
  });

const canvasToBlob = (canvas: HTMLCanvasElement, type = "image/jpeg", quality = QUALITY): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))), type, quality)
  );

const FONT = `"Montserrat", "Inter", system-ui, -apple-system, sans-serif`;

/**
 * Prepares a picked photo for the feed: optional centre crop (4:5 / 1:1),
 * downscale, and optional stats overlay baked in. Returns a JPEG blob.
 */
export const renderPostImage = async (
  objectUrl: string,
  options: { aspect: PostAspect; overlay?: WorkoutNumbers }
): Promise<Blob> => {
  const img = await loadImage(objectUrl);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (options.aspect !== "original") {
    const target = ASPECT_RATIO[options.aspect];
    if (sw / sh > target) {
      const newW = sh * target;
      sx = (sw - newW) / 2;
      sw = newW;
    } else {
      const newH = sw / target;
      sy = (sh - newH) / 2;
      sh = newH;
    }
  }

  const scale = Math.min(1, MAX_WIDTH / sw);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  if (options.overlay) {
    await loadFonts();
    drawPhotoNumbers(ctx, canvas.width, canvas.height, options.overlay);
  }
  return canvasToBlob(canvas);
};

/** Uploads to Cloudinary with progress (XHR — fetch has no upload progress). */
export const uploadPostImage = (
  blob: Blob,
  onProgress?: (fraction: number) => void,
  folder = "timeline"
): Promise<string> =>
  new Promise((resolve, reject) => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName) return reject(new Error("Cloudinary cloud name is not configured"));

    const formData = new FormData();
    formData.append("file", blob, "post.jpg");
    formData.append("upload_preset", uploadPreset || "ml_default");
    formData.append("folder", folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText).secure_url);
        } catch {
          reject(new Error("Invalid Cloudinary response"));
        }
      } else {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(formData);
  });

/** "sticker" = only the numbers on a transparent background, to put on top of a photo elsewhere */
export type ShareImageFormat = "story" | "post" | "sticker";

export interface WorkoutNumbers {
  summary: WorkoutSummary;
  /** Labels and locale for the numbers (same as the feed card) */
  labels: Parameters<typeof workoutCardModel>[1] & { records: string; pr: string };
  locale: string;
}

export interface StoryContent extends WorkoutNumbers {
  photoUrl?: string;
  /** "story" = 1080×1920 (Stories 9:16), "post" = 1080×1350 (feed 4:5) */
  format?: ShareImageFormat;
  /** Gold letters on black instead of black on gold; on a sticker, black letters instead of white */
  inverted?: boolean;
}

const INK = "#161718";

const font = (size: number, weight = 800) => `${weight} ${size}px ${FONT}`;

let fontsReady = false;

/** `fonts.load` finds nothing while the font's stylesheet is still on its way, so ask again for a moment */
const loadFonts = async () => {
  for (let i = 0; i < 20 && !fontsReady; i++) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 150));
    try {
      const faces = await Promise.all([800, 700, 600].map((weight) => document.fonts.load(`${weight} 40px Montserrat`)));
      fontsReady = faces.every((found) => found.length > 0);
    } catch {
      return; // offline: the system font
    }
  }
};

type Stat = { value: string; label: string };

/** The numbers as text, the one that tells the story first; records count as one of them */
const workoutNumbers = ({ summary, labels, locale }: WorkoutNumbers): { stats: Stat[]; records?: Stat } => {
  const { hero, secondary } = workoutCardModel(summary, labels, locale);
  const stats = [...(hero ? [hero] : []), ...secondary].map((m) => ({
    value: m.unit ? `${m.value} ${m.unit}` : m.value,
    label: m.label,
  }));
  // Old strength posts only hold how much was done
  if (!stats.length && summary.completionPercentage !== undefined) stats.push({ value: `${summary.completionPercentage}%`, label: labels.completed });
  const n = summary.records ?? 0;
  return { stats, records: n > 0 ? { value: String(n), label: n > 1 ? labels.records : labels.pr } : undefined };
};

/** "5 × 800 m" stays on one line */
const keepTogether = (name: string) => name.replace(/ × /g, "\u00a0×\u00a0").replace(/(\d) (?=(?:m|km|h|min|kg|W)\b)/g, "$1\u00a0");

/** Lines of `text` in the current font, none wider than `width` unless one word is */
const wrap = (ctx: CanvasRenderingContext2D, text: string, width: number): string[] =>
  keepTogether(text)
    .split(" ")
    .reduce<string[]>((lines, word) => {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && ctx.measureText(longer).width <= width) return [...lines.slice(0, -1), longer];
      return [...lines, word];
    }, []);

/** The EZ letters, `height` tall; `x` is their left or right edge */
const drawLetters = (ctx: CanvasRenderingContext2D, x: number, y: number, height: number, color: string, align: "left" | "right" = "left") => {
  const scale = height / 100;
  ctx.save();
  ctx.translate(align === "right" ? x - 162 * scale : x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(EZ_LETTERS));
  ctx.restore();
};

/** Numbers side by side from `left` to `right`; `base` is the baseline of the labels */
const drawStatRow = (
  ctx: CanvasRenderingContext2D,
  stats: Stat[],
  { left, right, base, size, color, soft, maxGap = 150, label = 0.5 }: { left: number; right: number; base: number; size: number; color: string; soft: string; maxGap?: number; label?: number }
) => {
  const minGap = 36;
  const widths = (scale: number) =>
    stats.map((s) => {
      ctx.font = font(size * scale);
      const value = ctx.measureText(s.value).width;
      ctx.font = font(size * label * scale, 600);
      return Math.max(value, ctx.measureText(s.label).width);
    });
  const total = widths(1).reduce((a, b) => a + b, 0);
  const scale = Math.min(1, (right - left - minGap * (stats.length - 1)) / total);
  const cols = widths(scale);
  const used = cols.reduce((a, b) => a + b, 0);
  const gap = stats.length > 1 ? Math.min(maxGap, (right - left - used) / (stats.length - 1)) : 0;
  let x = left;
  stats.forEach((s, i) => {
    ctx.font = font(size * scale);
    ctx.fillStyle = color;
    ctx.fillText(s.value, x, base - size * (label + 0.22));
    ctx.font = font(size * label * scale, 600);
    ctx.fillStyle = soft;
    ctx.fillText(s.label, x, base);
    x += cols[i] + gap;
  });
};

/** A photo stays the subject: name and three numbers at the bottom, the letters in a corner */
const drawPhotoNumbers = (ctx: CanvasRenderingContext2D, width: number, height: number, content: WorkoutNumbers, margin = 80) => {
  const { stats, records } = workoutNumbers(content);
  // A record says more than the number of sets
  const shown = records ? [...stats.filter((_, i) => i !== 1), records] : stats;
  ctx.save();
  ctx.scale(width / 1080, width / 1080);
  const H = (height * 1080) / width;
  const shade = ctx.createLinearGradient(0, H - margin - 480, 0, H);
  shade.addColorStop(0, "rgba(0,0,0,0)");
  shade.addColorStop(0.5, "rgba(0,0,0,0.5)");
  shade.addColorStop(1, "rgba(0,0,0,0.8)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, H - margin - 480, 1080, margin + 480);
  const top = ctx.createLinearGradient(0, 0, 0, margin + 200);
  top.addColorStop(0, "rgba(0,0,0,0.4)");
  top.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, 1080, margin + 200);

  drawLetters(ctx, 80, margin, 72, "#fff");
  drawStatRow(ctx, shown.slice(0, 3), { left: 80, right: 1000, base: H - margin, size: 72, color: "#fff", soft: "rgba(255,255,255,0.8)" });
  ctx.font = font(56, 700);
  ctx.fillStyle = "#fff";
  const lines = wrap(ctx, content.summary.workoutName, 920).slice(0, 2);
  lines.forEach((line, i) => ctx.fillText(line, 80, H - margin - 150 - (lines.length - 1 - i) * 64, 920));
  ctx.restore();
};

/**
 * Thin lines that say which sport it was: running lanes, waves, a wheel or a
 * weight plate. Drawn on a 375 × 300 field whose right edge is the poster's.
 */
const drawSport = (ctx: CanvasRenderingContext2D, sport: SportKey) => {
  const circle = (r: number, width: number) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(320, 90, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  if (sport === "strength") {
    circle(150, 14);
    circle(118, 5);
    circle(62, 9);
    circle(22, 9);
    return;
  }
  if (sport === "bike") {
    circle(150, 11);
    circle(17, 7);
    // Spokes leave the hub sideways and cross each other, as on a real wheel
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const hub = (i * Math.PI) / 12;
      const rim = hub + (i % 2 ? 0.75 : -0.75);
      ctx.moveTo(320 + Math.cos(hub) * 20, 90 + Math.sin(hub) * 20);
      ctx.lineTo(320 + Math.cos(rim) * 145, 90 + Math.sin(rim) * 145);
    }
    ctx.stroke();
    return;
  }
  ctx.lineWidth = 6;
  if (sport === "swim") {
    ctx.translate(375, 0);
    ctx.rotate(Math.PI / 4);
    for (let row = 0; row < 5; row++) {
      ctx.beginPath();
      for (let x = -420; x <= 420; x += 6) ctx.lineTo(x, 46 + row * 30 + Math.sin(x / 13) * 8);
      ctx.stroke();
    }
    return;
  }
  for (let lane = 0; lane < 6; lane++) {
    const r = 165 - lane * 24;
    ctx.beginPath();
    // The bend at the bottom left; both ends leave through the edges
    ctx.moveTo(175 + lane * 24, -400);
    ctx.arcTo(175 + lane * 24, 180 - lane * 24, 600, 180 - lane * 24, r);
    ctx.lineTo(600, 180 - lane * 24);
    ctx.stroke();
  }
};

/** Without a photo: a gold poster with the sport in thin lines, the main number big at the bottom */
const drawPoster = (ctx: CanvasRenderingContext2D, H: number, margin: number, content: StoryContent) => {
  const { stats, records } = workoutNumbers(content);
  const [hero, ...rest] = stats;
  const color = content.inverted ? BRAND_GOLD : INK;
  const soft = content.inverted ? "rgba(181,132,60,0.85)" : "rgba(22,23,24,0.78)";
  // 0 on the low card in the feed, 1 on a story: there is room for everything to grow
  const tall = Math.min(1, Math.max(0, (H - 864) / (1920 - 864)));
  const left = 52 + 28 * tall;
  const width = 1080 - left * 2;
  ctx.fillStyle = content.inverted ? INK : BRAND_GOLD;
  ctx.fillRect(0, 0, 1080, H);

  ctx.save();
  const zoom = 2.88 * (1 + 0.4 * tall);
  const sport = sportKey(content.summary.workoutType);
  // The waves come out of the corner itself
  ctx.translate(1080 - 375 * zoom, sport === "swim" ? 0 : 260 * tall);
  ctx.scale(zoom, zoom);
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = color;
  drawSport(ctx, sport);
  ctx.restore();

  drawLetters(ctx, left, margin, 70 + 30 * tall, color);

  let y = H - margin;
  const row = [...rest, ...(records ? [records] : [])].slice(0, 3);
  if (row.length) {
    const size = 58 + 10 * tall;
    drawStatRow(ctx, row, { left, right: left + width, base: y, size, maxGap: 280, label: 0.6, color, soft });
    y -= size * 1.5 + 82 + 14 * tall;
  }
  if (hero) {
    // The unit is small beside the number; letters sit closer than the font puts them
    const [value, unit = ""] = hero.value.split(" ");
    const parts = [...value].map((text) => ({ text, size: 1 })).concat([...unit].map((text) => ({ text, size: 0.4 })));
    ctx.font = font(100);
    const steps = parts.map((c, i) => (ctx.measureText(c.text).width / 100 - 0.05) * c.size + (i === value.length - 1 && unit ? 0.1 : 0));
    const size = Math.min((width * (0.9 + 0.1 * tall)) / steps.reduce((a, b) => a + b, 0), 290 + 60 * tall);
    let x = left - size * 0.02;
    ctx.fillStyle = color;
    parts.forEach((c, i) => {
      ctx.font = font(size * c.size);
      ctx.fillText(c.text, x, y);
      x += steps[i] * size;
    });
    y -= size * 0.72 + 44 + 20 * tall;
  }
  const nameSize = 49 + 15 * tall;
  ctx.font = font(nameSize, 700);
  ctx.fillStyle = color;
  const lines = wrap(ctx, content.summary.workoutName, width).slice(0, 2);
  lines.forEach((line, i) => ctx.fillText(line, left, y - (lines.length - 1 - i) * nameSize * 1.15, width));
};

/** The poster on the page itself (feed, new post, finished workout), as wide as `width` CSS pixels */
export const paintPoster = async (canvas: HTMLCanvasElement, width: number, height: number, content: WorkoutNumbers, isCurrent = () => true) => {
  if (!fontsReady) await loadFonts();
  // Something newer was drawn while the font loaded
  if (!isCurrent()) return;
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = canvas.width / 1080;
  ctx.scale(scale, scale);
  drawPoster(ctx, canvas.height / scale, 52, { ...content, inverted: content.summary.dark });
};

/** The poster's lines alone, in `color`: the picture of a workout that has nothing else to show */
export const paintSport = (canvas: HTMLCanvasElement, width: number, height: number, sport: SportKey, color: string) => {
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  // As wide as on the poster, and never so low that only a sliver of the lines shows
  const zoom = Math.max(canvas.width / 375, canvas.height / 260);
  ctx.translate(canvas.width - 375 * zoom, 0);
  ctx.scale(zoom, zoom);
  ctx.strokeStyle = color;
  drawSport(ctx, sport);
};

/** What the poster says, for screen readers */
export const posterText = (content: WorkoutNumbers) => {
  const { stats, records } = workoutNumbers(content);
  return [content.summary.workoutName, ...[...stats, ...(records ? [records] : [])].map((s) => `${s.label}: ${s.value}`)].join(", ");
};

/** Only letters, nothing behind them: name, numbers and the logo in one centred stack */
const drawSticker = (canvas: HTMLCanvasElement, content: StoryContent) => {
  const ctx = canvas.getContext("2d")!;
  const { stats, records } = workoutNumbers(content);
  const shown = records ? [...stats.filter((_, i) => i !== 1), records] : stats;
  const rows = shown.slice(0, 3);
  canvas.width = 900;
  canvas.height = 80 + rows.length * 220 + 130;
  const color = content.inverted ? INK : "#fff";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  // Keeps white letters readable on a bright photo
  if (!content.inverted) {
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 18;
  }
  rows.forEach((s, i) => {
    const y = 40 + i * 220;
    ctx.font = font(42, 600);
    ctx.fillText(s.label, 450, y + 40, 840);
    ctx.font = font(124);
    ctx.fillText(s.value, 450, y + 154, 840);
  });
  drawLetters(ctx, 450 - (162 * 0.9) / 2, canvas.height - 130, 90, color);
};

/** The image of a finished workout to share outside the app */
export const renderStoryImage = async (content: StoryContent): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  await loadFonts();

  if (content.format === "sticker") {
    drawSticker(canvas, content);
    return canvasToBlob(canvas, "image/png");
  }

  const W = (canvas.width = 1080);
  const H = (canvas.height = content.format === "post" ? 1350 : 1920);
  // Stories hide the edges behind their own buttons, so more room is left there
  const margin = content.format === "post" ? 90 : 200;

  // CORS or network: the poster instead
  const photo = content.photoUrl ? await loadImage(content.photoUrl).catch(() => null) : null;
  if (photo) {
    const scale = Math.max(W / photo.naturalWidth, H / photo.naturalHeight);
    const [w, h] = [photo.naturalWidth * scale, photo.naturalHeight * scale];
    ctx.drawImage(photo, (W - w) / 2, (H - h) / 2, w, h);
    drawPhotoNumbers(ctx, W, H, content, margin);
    return canvasToBlob(canvas, "image/png");
  }

  drawPoster(ctx, H, margin, content);
  return canvasToBlob(canvas, "image/png");
};

/** False when the browser cannot put an image on the clipboard */
export const copyImage = async (blob: Blob): Promise<boolean> => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
};

/** Opens the native share sheet with the image (Instagram is there on phones), else downloads it. */
export const shareOrDownloadImage = async (blob: Blob, fileName: string, title: string): Promise<"shared" | "downloaded" | "cancelled"> => {
  const file = new File([blob], fileName, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title });
      return "shared";
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
};
