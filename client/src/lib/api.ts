import { authClient } from "./auth-client";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  try {
    const tokenResult = await authClient.token();
    if (tokenResult.data?.token) headers.set("Authorization", `Bearer ${tokenResult.data.token}`);
  } catch {
    // Public requests remain available without a session.
  }
  const response = await fetch(`${API}${path.startsWith("/") ? path : `/${path}`}`, {
    ...init, headers, credentials: "include", cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || body.error || "Something went wrong. Please try again.");
  return body as T;
}

export function money(value: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 0 }).format(value || 0);
}
