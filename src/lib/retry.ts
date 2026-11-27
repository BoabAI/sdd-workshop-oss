export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function retryable(error: unknown) {
  if (error instanceof HttpError) {
    return error.status >= 500 || error.status === 408 || error.status === 429;
  }
  return !(error instanceof DOMException && error.name === "AbortError");
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

export function waitForOnline(signal?: AbortSignal) {
  if (typeof navigator === "undefined" || navigator.onLine) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    const done = () => {
      window.removeEventListener("online", done);
      resolve();
    };
    window.addEventListener("online", done);
    signal?.addEventListener(
      "abort",
      () => {
        window.removeEventListener("online", done);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

export async function withRetry<T>(
  attempt: () => Promise<T>,
  {
    attempts = 5,
    signal,
    onRetry,
  }: {
    attempts?: number;
    signal?: AbortSignal;
    onRetry?: (attempt: number) => void;
  } = {},
): Promise<T> {
  for (let i = 1; ; i++) {
    await waitForOnline(signal);
    try {
      return await attempt();
    } catch (error) {
      if (i >= attempts || !retryable(error) || signal?.aborted) throw error;
      onRetry?.(i);
      await sleep(Math.min(1000 * 2 ** (i - 1), 8000), signal);
    }
  }
}
