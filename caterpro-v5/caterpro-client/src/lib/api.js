"use client";

import { authClient, API_BASE_URL } from "./auth-client";

let cachedToken = null;
let cachedAt = 0;
const TOKEN_TTL_MS = 4 * 60 * 1000;

export function clearCachedToken() {
  cachedToken = null;
  cachedAt = 0;
}

async function getBearerToken() {
  const now = Date.now();
  if (cachedToken && now - cachedAt < TOKEN_TTL_MS) {
    return cachedToken;
  }
  try {
    const res = await authClient.token();
    const token = res?.data?.token || null;
    if (token) {
      cachedToken = token;
      cachedAt = now;
    }
    return token;
  } catch {
    return null;
  }
}

export async function apiFetch(path, options = {}) {
  const { auth = false, method = "GET", body, headers = {} } = options;
  const finalHeaders = { ...headers };

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = await getBearerToken();
    if (token) {
      finalHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: finalHeaders,
    credentials: "include",
    body: body !== undefined ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}
