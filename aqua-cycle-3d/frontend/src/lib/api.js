const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const TOKEN_KEY = "aqua_cycle_token";

export const docsUrl = `${API_BASE}/api/docs`;
export const healthUrl = `${API_BASE}/api/health`;
export { API_BASE };

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

async function request(path, { method = "GET", body, auth = true, raw = false } = {}) {
  const headers = { Accept: raw ? "*/*" : "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Cannot reach the simulation server. Check that the backend is running and VITE_API_URL is correct.",
      0
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const payload = await response.json();
      if (typeof payload.detail === "string") message = payload.detail;
      else if (Array.isArray(payload.detail) && payload.detail[0]?.msg) message = payload.detail[0].msg;
      else if (payload.detail) message = JSON.stringify(payload.detail);
    } catch {
      /* non-JSON error body */
    }
    if (response.status === 401 && auth) message = "Your session has expired. Please sign in again.";
    throw new ApiError(message, response.status);
  }

  if (raw) return response;
  if (response.status === 204) return null;
  return response.json();
}

function query(params = {}) {
  const usable = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== ""
  );
  if (!usable.length) return "";
  return "?" + usable.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&");
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),
  me: () => request("/auth/me"),
  logout: () => request("/auth/logout", { method: "POST" }),

  samples: {
    list: (params) => request(`/samples${query(params)}`),
    get: (id) => request(`/samples/${id}`),
    create: (payload) => request("/samples", { method: "POST", body: payload }),
    update: (id, payload) => request(`/samples/${id}`, { method: "PATCH", body: payload }),
    remove: (id) => request(`/samples/${id}`, { method: "DELETE" }),
    demo: (source) => request(`/samples/demo${query({ source })}`, { method: "POST" }),
    compare: (ids) => request(`/samples/compare${query({ ids: ids.join(",") })}`),
  },

  simulations: {
    list: (params) => request(`/simulations${query(params)}`),
    start: (sampleId) => request("/simulations", { method: "POST", body: { sample_id: sampleId } }),
    get: (id) => request(`/simulations/${id}`),
    progress: (id, payload) => request(`/simulations/${id}/progress`, { method: "PATCH", body: payload }),
    decide: (id, soilMoisture) =>
      request(`/simulations/${id}/decision`, {
        method: "POST",
        body: { soil_moisture_pct: soilMoisture },
      }),
    remove: (id) => request(`/simulations/${id}`, { method: "DELETE" }),
    report: async (id) => {
      const response = await request(`/simulations/${id}/report`, { raw: true });
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const match = disposition.match(/filename="?([^";]+)"?/);
      return { blob, filename: match ? match[1] : `aqua-cycle-3d-${id}.pdf` };
    },
  },

  irrigation: {
    defaults: () => request("/irrigation/defaults"),
    simulate: (payload) => request("/irrigation/simulate", { method: "POST", body: payload }),
    records: () => request("/irrigation/records"),
    reset: (sessionId) => request(`/irrigation/session/${sessionId}`, { method: "DELETE" }),
  },

  analytics: {
    summary: () => request("/analytics/summary"),
    trends: (days = 30) => request(`/analytics/trends${query({ days })}`),
    monthly: (months = 6) => request(`/analytics/monthly${query({ months })}`),
  },

  config: {
    get: () => request("/config"),
    publicConfig: () => request("/config/public", { auth: false }),
    updateCriteria: (payload) => request("/config/criteria", { method: "PUT", body: payload }),
    resetCriteria: () => request("/config/criteria", { method: "DELETE" }),
  },
};

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
