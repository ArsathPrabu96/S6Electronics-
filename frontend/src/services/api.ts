/**
 * Thin REST client for the FastAPI backend.
 * Auth uses an httpOnly session cookie set by the server, so no token is ever
 * readable from JavaScript. Every request carries X-Requested-With, which the
 * backend requires on state-changing calls as a CSRF guard (with SameSite cookies).
 */
export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api/v1";

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

type Json = Record<string, unknown> | unknown[];

async function request<T>(method: string, path: string, body?: Json | FormData, signal?: AbortSignal): Promise<T> {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      signal,
      headers: {
        "X-Requested-With": "syn6",
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "Can't reach the SYN6 server. Check that the backend is running and try again.");
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    let msg = (data && (data.detail as string)) || `Request failed (${res.status})`;
    let fields: Record<string, string> | undefined;
    // FastAPI validation errors come back as a list
    if (Array.isArray(data?.detail)) {
      fields = {};
      for (const d of data.detail) {
        const key = String(d.loc?.[d.loc.length - 1] ?? "form");
        fields[key] = String(d.msg).replace(/^Value error, /, "");
      }
      msg = Object.values(fields)[0] ?? "Some fields need attention.";
    }
    throw new ApiError(res.status, msg, fields);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>("GET", path, undefined, signal),
  post: <T>(path: string, body?: Json | FormData) => request<T>("POST", path, body),
  put: <T>(path: string, body?: Json) => request<T>("PUT", path, body),
  patch: <T>(path: string, body?: Json) => request<T>("PATCH", path, body),
  del: <T>(path: string) => request<T>("DELETE", path),
};

export function qs(params: Record<string, unknown>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (Array.isArray(v)) v.forEach((x) => sp.append(k, String(x)));
    else sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
