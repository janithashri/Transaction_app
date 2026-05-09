/**
 * All HTTP calls to FastAPI go through here.
 * Change VITE_API_URL if your backend runs on another host/port.
 */
const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const TOKEN_KEY = "access_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function formatError(body, status) {
  if (!body) return `Request failed (${status})`;
  const d = body.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg || JSON.stringify(x)).join("; ");
  return JSON.stringify(body);
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  const auth = token ?? getToken();
  if (auth) headers.Authorization = `Bearer ${auth}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { detail: text || "Invalid JSON from server" };
  }

  if (!res.ok) throw new Error(formatError(json, res.status));
  return json;
}

/** --- Public API matching your FastAPI routes --- */

export function register(email, password) {
  return request("/auth/register", { method: "POST", body: { email, password }, token: null });
}

export function login(email, password) {
  return request("/auth/login", { method: "POST", body: { email, password }, token: null });
}

export function fetchAccounts() {
  return request("/accounts");
}

export function createAccount(account_type, initial_balance) {
  return request("/accounts", { method: "POST", body: { account_type, initial_balance } });
}

export function fetchTransactions(params = {}) {
  const q = new URLSearchParams();
  if (params.category) q.set("category", params.category);
  if (params.min_amount != null && params.min_amount !== "") q.set("min_amount", params.min_amount);
  if (params.max_amount != null && params.max_amount !== "") q.set("max_amount", params.max_amount);
  if (params.type) q.set("type", params.type);
  if (params.suspicious === true || params.suspicious === false) q.set("suspicious", String(params.suspicious));
  q.set("page", params.page ?? 1);
  q.set("limit", params.limit ?? 20);
  const qs = q.toString();
  return request(`/transactions${qs ? `?${qs}` : ""}`);
}

export function createTransaction(payload) {
  return request("/transactions", { method: "POST", body: payload });
}

export function fetchDashboard() {
  return request("/analytics/dashboard");
}
