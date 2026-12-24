import { describe, expect, it } from "vitest";
import { isSafeToReload } from "./safeReload";

const at = (path: string, extra = {}) =>
  isSafeToReload({ path, typedPath: null, dialogOpen: false, unsaved: false, ...extra });

describe("isSafeToReload", () => {
  it("allows ordinary screens", () => {
    expect(at("/athlete/calendar")).toBe(true);
    expect(at("/athlete/workout/abc")).toBe(true);
    expect(at("/admin")).toBe(true);
  });
  it("never during a workout session or in an editor", () => {
    expect(at("/athlete/workout/abc/session")).toBe(false);
    expect(at("/admin/workouts/new")).toBe(false);
    expect(at("/admin/workouts/strength/abc/edit")).toBe(false);
  });
  it("never with typed text, an open window or unsaved changes", () => {
    expect(at("/athlete/chat", { typedPath: "/athlete/chat" })).toBe(false);
    expect(at("/athlete", { dialogOpen: true })).toBe(false);
    expect(at("/athlete", { unsaved: true })).toBe(false);
  });
  it("text typed on another screen doesn't count", () => {
    expect(at("/athlete", { typedPath: "/login" })).toBe(true);
  });
});
