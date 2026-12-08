// Read the backend API base URL from Vite environment variables.
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

// Small fetch wrapper that attaches JSON headers and the stored Bearer token.
export async function apiRequest(path, options = {}) {
  const token = options.token || localStorage.getItem("medislot_token");
  const headers = {
    ...(options.headers || {})
  };

  if (options.body !== undefined && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || "Request failed");
    error.status = response.status;
    error.errors = payload.errors || [];
    throw error;
  }

  return payload;
}
