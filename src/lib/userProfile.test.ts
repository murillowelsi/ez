import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { READ_BUDGET_MS, RETRY_DELAYS_MS, isConnectionError, readWithFreshToken, readWithRetry } from "./userProfile";

const err = (code: string) => Object.assign(new Error(code), { code });
const offline = () => err("unavailable");
const missingDoc = { exists: () => false };
const profileDoc = { exists: () => true };

const setup = (read: () => Promise<unknown>) => ({
  read: vi.fn(read),
  refreshToken: vi.fn(async () => "token"),
  reconnect: vi.fn(async () => {}),
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("readWithRetry", () => {
  it("returns a missing profile as an answer, without trying again", async () => {
    const deps = setup(async () => missingDoc);
    await expect(readWithRetry(deps)).resolves.toBe(missingDoc);
    expect(deps.read).toHaveBeenCalledTimes(1);
    expect(deps.reconnect).not.toHaveBeenCalled();
  });

  it("recovers when the connection comes back", async () => {
    const deps = setup(async () => profileDoc);
    deps.read.mockRejectedValueOnce(offline());
    const result = readWithRetry(deps);
    await vi.runAllTimersAsync();
    await expect(result).resolves.toBe(profileDoc);
    expect(deps.read).toHaveBeenCalledTimes(2);
    expect(deps.reconnect).toHaveBeenCalledTimes(1);
  });

  it("rejects with the connection error after the last attempt", async () => {
    const deps = setup(async () => {
      throw offline();
    });
    const result = readWithRetry(deps).catch((e) => e);
    await vi.runAllTimersAsync();
    expect(isConnectionError(await result)).toBe(true);
    expect(deps.read).toHaveBeenCalledTimes(RETRY_DELAYS_MS.length + 1);
  });

  it("gives up as a connection error when the read hangs", async () => {
    const deps = setup(() => new Promise(() => {}));
    const result = readWithRetry(deps).catch((e) => e);
    await vi.advanceTimersByTimeAsync(READ_BUDGET_MS);
    expect(isConnectionError(await result)).toBe(true);
  });

  it("does not repeat a failure that is not the connection", async () => {
    const deps = setup(async () => {
      throw err("permission-denied");
    });
    const error = await readWithRetry(deps).catch((e) => e);
    expect(isConnectionError(error)).toBe(false);
    expect(deps.read).toHaveBeenCalledTimes(2); // the token refresh only
    expect(deps.reconnect).not.toHaveBeenCalled();
  });
});

describe("readWithFreshToken", () => {
  it("refreshes the token once on permission-denied", async () => {
    const deps = setup(async () => profileDoc);
    deps.read.mockRejectedValueOnce(err("firestore/permission-denied"));
    await expect(readWithFreshToken(deps)).resolves.toBe(profileDoc);
    expect(deps.refreshToken).toHaveBeenCalledTimes(1);
  });

  it("does not refresh the token when offline", async () => {
    const deps = setup(async () => {
      throw offline();
    });
    await expect(readWithFreshToken(deps)).rejects.toMatchObject({ code: "unavailable" });
    expect(deps.refreshToken).not.toHaveBeenCalled();
  });
});
