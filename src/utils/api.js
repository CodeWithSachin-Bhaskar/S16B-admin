export const API_BASE = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export const getAdminToken = () => localStorage.getItem('s16b_admin_token') || '';
export const setAdminToken = (token) => {
  if (token) localStorage.setItem('s16b_admin_token', token);
  else localStorage.removeItem('s16b_admin_token');
};

export const adminFetch = async (path, options = {}) => {
  const token = getAdminToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const rawText = await res.text().catch(() => '');
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = { success: false, message: rawText.slice(0, 140) || `Server error (HTTP ${res.status})` };
    }
    if (!res.ok && !data.message) {
      data.message = `Request failed (HTTP ${res.status})`;
    }
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: {
        success: false,
        message: err?.message || 'Cannot connect to backend server. Please verify backend is running on port 5000.',
      },
    };
  }
};
