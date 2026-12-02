import axios from 'axios';
import globals from './globals';

// The documentation endpoints remain read-only fallbacks during deployment and rollback.
const endpoints = ['/api/health', '/v2/api-docs', '/v3/api-docs']
  .map(path => new URL(path, globals.api.places).toString());

const MAX_ATTEMPTS = 6;
const REQUEST_TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 2000;
const READY_TTL_MS = 15000;

let pending: Promise<void> | undefined;
let readyUntil = 0;

const isReady = (data: unknown, endpoint: number): boolean => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;

  const document = data as { status?: unknown; swagger?: unknown; openapi?: unknown };

  if (endpoint === 0) return document.status === 'UP';
  if (endpoint === 1) return document.swagger === '2.0';
  return typeof document.openapi === 'string' && /^3\.\d+\.\d+$/.test(document.openapi);
};

async function probeBackend(): Promise<void> {
  // Resolve the endpoint again for each warm-up, including after a rollback.
  let endpoint = 0;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const deadline = Date.now() + REQUEST_TIMEOUT_MS;

      while (endpoint < endpoints.length) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) throw new Error('Readiness attempt timed out');

        try {
          const response = await axios.get(endpoints[endpoint], { timeout: remaining });

          if (response.status === 200 && isReady(response.data, endpoint)) {
            readyUntil = Date.now() + READY_TTL_MS;
            return;
          }
          break;
        } catch (error) {
          if (endpoint < endpoints.length - 1 && axios.isAxiosError(error)
              && error.response?.status === 404) {
            endpoint += 1;
            continue;
          }
          throw error;
        }
      }
    } catch (error) {
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;

      if (status && ![502, 503, 504].includes(status)) {
        throw error;
      }
    }

    if (attempt + 1 < MAX_ATTEMPTS) {
      await new Promise<void>(resolve => {
        setTimeout(resolve, RETRY_DELAY_MS);
      });
    }
  }

  throw new Error('The demo server is not ready yet');
}

export function warmBackend(): Promise<void> {
  if (Date.now() < readyUntil) {
    return Promise.resolve();
  }

  if (!pending) {
    pending = probeBackend().finally(() => {
      pending = undefined;
    });
  }

  return pending;
}

export function waitForBackend(signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(
      new DOMException('Search cancelled', 'AbortError')
    );
  }

  // Cancelling one search must not cancel the shared background warm-up.
  return new Promise<void>((resolve, reject) => {
    const cancelled = () => {
      signal.removeEventListener('abort', cancelled);
      reject(new DOMException('Search cancelled', 'AbortError'));
    };

    signal.addEventListener('abort', cancelled, { once: true });

    warmBackend().then(
      () => {
        signal.removeEventListener('abort', cancelled);
        resolve();
      },
      error => {
        signal.removeEventListener('abort', cancelled);
        reject(error);
      }
    );
  });
}
