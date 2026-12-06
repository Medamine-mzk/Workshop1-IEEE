const API = import.meta.env.VITE_API_URL || "/api";
const ANALYTICS_KEY = import.meta.env.VITE_ANALYTICS_SECRET_KEY; // secret in the bundle!

export const getToken = () => localStorage.getItem("token");

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: "Bearer " + getToken() } : {}),
      "X-Analytics-Key": ANALYTICS_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { data });
  return data;
}
