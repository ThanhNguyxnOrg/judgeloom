import { useAuthStore } from "./auth-store";

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function parseError(res: Response): Promise<ApiError> {
  let data: unknown = null;
  let message = `Request failed (${res.status})`;
  try {
    data = await res.json();
    if (data && typeof data === "object") {
      const rec = data as Record<string, unknown>;
      if (typeof rec.detail === "string") message = rec.detail;
      else if (typeof rec.message === "string") message = rec.message;
      else if (typeof rec.error === "string") message = rec.error;
    }
  } catch {
    // ignore json parse error
  }
  return new ApiError(res.status, message, data);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  const token = auth ? useAuthStore.getState().accessToken : null;

  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has("Content-Type") && rest.body && !(rest.body instanceof FormData)) {
    finalHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...rest,
    headers: finalHeaders,
    cache: "no-store",
  });

  if (!res.ok) {
    throw await parseError(res);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export function buildWsUrl(path: string): string {
  if (typeof window === "undefined") return "";
  const explicit = process.env.NEXT_PUBLIC_WS_ORIGIN;
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = explicit ? explicit.replace(/^https?:/, proto) : `${proto}//${window.location.host}`;
  const token = useAuthStore.getState().accessToken;
  const sep = path.includes("?") ? "&" : "?";
  return token ? `${host}${path}${sep}token=${encodeURIComponent(token)}` : `${host}${path}`;
}
