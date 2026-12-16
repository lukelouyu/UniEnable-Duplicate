// A scripted fake fetch for api.ts tests. It records every call (a mock) and answers with
// prepared responses (a stub). It never touches the network.
import type { FetchInit, FetchLike, FetchResponseLike } from '../../src/api';

/** One recorded call to the fake fetch. */
export interface RecordedCall {
  url: string;
  init: FetchInit;
}

/** What the fake answers for one call: a response, an error to throw, or 'hang' (waits for abort). */
export type FakeReply = FetchResponseLike | Error | 'hang';

/**
 * Makes a response with a JSON body.
 * @param status - HTTP status.
 * @param body - Any JSON value.
 * @param headers - Extra response headers (names are case-insensitive).
 */
export function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): FetchResponseLike {
  return textResponse(status, JSON.stringify(body), headers);
}

/**
 * Makes a response with a raw text body (e.g. a proxy's HTML page).
 * @param status - HTTP status.
 * @param text - The body.
 * @param headers - Extra response headers (names are case-insensitive).
 */
export function textResponse(status: number, text: string, headers: Record<string, string> = {}): FetchResponseLike {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => lower[name.toLowerCase()] ?? null },
    text: async () => text,
  };
}

/** A fake fetch plus what it recorded. */
export interface FakeFetch {
  fetch: FetchLike;
  calls: RecordedCall[];
}

/**
 * Makes a fake fetch that gives the replies in order, one per call.
 * A call with no reply left fails the test with a clear error.
 * @param replies - The replies, in call order.
 */
export function createFakeFetch(...replies: FakeReply[]): FakeFetch {
  const calls: RecordedCall[] = [];
  const queue = [...replies];
  const fetch: FetchLike = (url, init) => {
    calls.push({ url, init });
    const reply = queue.shift();
    if (reply === undefined) {
      return Promise.reject(new Error(`Fake fetch: no reply prepared for call ${calls.length} (${url})`));
    }
    if (reply === 'hang') {
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('Aborted')));
      });
    }
    if (reply instanceof Error) {
      return Promise.reject(reply);
    }
    return Promise.resolve(reply);
  };
  return { fetch, calls };
}
