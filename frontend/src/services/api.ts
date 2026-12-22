const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("taskflow-token");
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    localStorage.removeItem("taskflow-token");
    window.dispatchEvent(new Event("taskflow:unauthorized"));
  }
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data as T;
}

export function attachmentUrl(taskId: string) {
  return `${baseUrl}/tasks/${taskId}/attachment`;
}
