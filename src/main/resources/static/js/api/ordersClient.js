// HTTP client for the order service (/api/v1/Orders). The path is case-sensitive.
//
// Errors:
//   NetworkError - the service could not be reached (or timed out)
//   ApiError     - the service answered with an error status. `message` is the service's
//                  errorMessage when it sent one, otherwise a generic line with the status code.
//   ApiError.notFound is true for "Order with ID ... not found." (the service answers 400, not 404).

import { toRequestOrder, fromResponseOrder } from './adapters.js';

export class NetworkError extends Error {
  constructor() {
    super('Can’t reach the kitchen. Check that the order service is running.');
    this.name = 'NetworkError';
    this.kind = 'network';
  }
}

export class ApiError extends Error {
  constructor(status, errorMessage) {
    super(errorMessage || `Something went wrong (status ${status}). Please try again.`);
    this.name = 'ApiError';
    this.kind = 'api';
    this.status = status;
    this.hasServiceMessage = Boolean(errorMessage);
    this.notFound = status === 400 && /not found\.?\s*$/i.test(errorMessage || '');
  }
}

export function createOrdersClient({ baseUrl = '', fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  const root = `${baseUrl}/api/v1/Orders`;

  async function request(method, path = '', body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetchImpl(`${root}${path}`, {
        method,
        headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }

    const text = await res.text().catch(() => '');
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }
    if (!res.ok) throw new ApiError(res.status, typeof json?.errorMessage === 'string' ? json.errorMessage : '');
    return json;
  }

  return {
    async createOrder(items) {
      return fromResponseOrder(await request('POST', '', toRequestOrder(items)));
    },
    async listOrders() {
      const json = await request('GET');
      return Array.isArray(json) ? json.map(fromResponseOrder) : [];
    },
    async updateOrder(id, items) {
      return fromResponseOrder(await request('PUT', `/${encodeURIComponent(id)}`, toRequestOrder(items)));
    },
    async deleteOrder(id) {
      await request('DELETE', `/${encodeURIComponent(id)}`);
    },
  };
}
