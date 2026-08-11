const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.error || 'Something went wrong', response.status);
  }
  return data;
}

export const authApi = {
  register: (username, password) =>
    request('/auth/register', { method: 'POST', body: { username, password } }),
  login: (username, password) =>
    request('/auth/login', { method: 'POST', body: { username, password } }),
};

export const tasksApi = {
  list: (token, search) =>
    request(`/tasks${search ? `?search=${encodeURIComponent(search)}` : ''}`, { token }),
  get: (token, id) => request(`/tasks/${id}`, { token }),
  create: (token, task) => request('/tasks', { method: 'POST', body: task, token }),
  update: (token, id, task) => request(`/tasks/${id}`, { method: 'PUT', body: task, token }),
  remove: (token, id) => request(`/tasks/${id}`, { method: 'DELETE', token }),
  reorder: (token, orderedIds) =>
    request('/tasks/reorder', { method: 'PATCH', body: { orderedIds }, token }),
};

export { ApiError };
