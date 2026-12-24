import { getErrorCode } from "./errors";

/** Waits before each new attempt when the profile read fails. */
export const RETRY_DELAYS_MS = [1000, 2000];
/** Nobody waits longer than this on "Signing in...", even on a connection that hangs. */
export const READ_BUDGET_MS = 15000;

const CONNECTION_CODES = ["unavailable", "deadline-exceeded", "auth/network-request-failed"];

/** The read never got an answer, so nothing is known about the account. */
export const isConnectionError = (error: unknown): boolean =>
  CONNECTION_CODES.includes(getErrorCode(error) ?? "");

interface ReadOptions<T> {
  read: () => Promise<T>;
  refreshToken: () => Promise<unknown>;
}

// Right after sign-in the first Firestore read can race the new auth token and
// fail with permission-denied: refresh the token and try once more.
export const readWithFreshToken = async <T>({ read, refreshToken }: ReadOptions<T>): Promise<T> => {
  try {
    return await read();
  } catch (error) {
    if (getErrorCode(error) !== "permission-denied") throw error;
    await refreshToken();
    return await read();
  }
};

interface RetryOptions<T> extends ReadOptions<T> {
  /** Runs before each new attempt, to drop the connection that failed. */
  reconnect: () => Promise<unknown>;
}

/**
 * Same read, tried again for a moment while the failure is the connection.
 * Rejects with the last error; a missing document is a normal result, not an error.
 */
export const readWithRetry = async <T>({ read, refreshToken, reconnect }: RetryOptions<T>): Promise<T> => {
  let lastError: unknown = Object.assign(new Error("Profile read timed out"), { code: "deadline-exceeded" });
  let expired = false;

  const attempts = async (): Promise<T> => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await readWithFreshToken({ read, refreshToken });
      } catch (error) {
        lastError = error;
        if (!isConnectionError(error) || attempt >= RETRY_DELAYS_MS.length) throw error;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
        if (expired) throw error;
        await reconnect();
      }
    }
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const budget = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expired = true;
      reject(lastError);
    }, READ_BUDGET_MS);
  });
  try {
    return await Promise.race([attempts(), budget]);
  } finally {
    clearTimeout(timer);
  }
};
