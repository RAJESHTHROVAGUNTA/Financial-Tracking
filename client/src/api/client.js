export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onUnauthorized = () => {};

/** Lets the auth context react when a session expires in the middle of using the app. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/** Turns { month: '2026-12', type: '' } into '?month=2026-12', leaving out empty values. */
export function toQuery(params) {
  const entries = Object.entries(params).filter(([, value]) => value !== '' && value != null);
  return entries.length ? `?${new URLSearchParams(entries)}` : '';
}

async function request(method, path, { body, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  const data = await response.json().catch((error) => {
    if (error.name === 'AbortError') throw error;
    if (response.ok) throw new ApiError(response.status, 'The server sent an unexpected response.');
    return null;
  });
  if (!response.ok) {
    if (response.status === 401) onUnauthorized();
    throw new ApiError(
      response.status,
      data?.message ?? 'Something went wrong. Please try again.',
      data?.fields,
    );
  }
  return data;
}

export const api = {
  get: (path, signal) => request('GET', path, { signal }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  delete: (path) => request('DELETE', path),
};
