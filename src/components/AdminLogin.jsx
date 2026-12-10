import { useState } from 'react';
import { adminFetch, setAdminToken } from '../utils/api';
import { swalToast } from '../utils/swal';

const ADMIN_LOGIN_CSS = `
.admin-login-backdrop {
  font-family: 'Inter', sans-serif;
  background: radial-gradient(circle at 50% 20%, #152e4d 0%, #081426 60%, #030a14 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  color: #f1f5f9;
}
.admin-card {
  background: #0f1d30;
  border: 1px solid rgba(56, 189, 248, 0.25);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6), 0 0 40px rgba(56, 189, 248, 0.1);
  border-radius: 0;
  overflow: hidden;
  width: 100%;
  max-width: 440px;
}
.admin-header {
  background: linear-gradient(180deg, #162a45 0%, #0f1d30 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 32px 24px 24px;
  text-align: center;
}
.admin-icon-shield {
  width: 68px;
  height: 68px;
  border-radius: 0;
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 1.8rem;
  margin-bottom: 16px;
  box-shadow: 0 8px 24px rgba(2, 132, 199, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.admin-brand-title {
  font-family: 'Outfit', sans-serif;
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #fff;
  margin-bottom: 4px;
}
.admin-brand-title span {
  color: #38bdf8;
}
.form-control-admin {
  background: #081426 !important;
  border: 1px solid #1e3a5f !important;
  color: #f1f5f9 !important;
  border-radius: 0 !important;
  padding: 12px 14px;
  font-size: 0.95rem;
  transition: all 0.2s ease;
}
.form-control-admin:focus {
  border-color: #38bdf8 !important;
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2) !important;
  color: #fff !important;
}
.input-group-admin-text {
  background: #081426;
  border: 1px solid #1e3a5f;
  color: #64748b;
  border-radius: 0;
  padding: 0 14px;
}
.btn-admin-submit {
  background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
  border: none;
  color: #fff;
  font-weight: 700;
  padding: 13px;
  border-radius: 0 !important;
  font-size: 1rem;
  letter-spacing: 0.5px;
  transition: all 0.2s;
  box-shadow: 0 6px 20px rgba(2, 132, 199, 0.35);
}
.btn-admin-submit:hover {
  background: linear-gradient(135deg, #0369a1 0%, #075985 100%);
  color: #fff;
  transform: translateY(-1px);
  box-shadow: 0 8px 24px rgba(2, 132, 199, 0.5);
}
`;

export default function AdminLogin({ onLogin }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemoAdmin = () => {
    setLogin('admin@s16b.com');
    setPassword('password123');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { ok, data } = await adminFetch('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ login, password, remember }),
      });

      if (!ok || !data.success) {
        const errMsg = data.message || 'Invalid administrator credentials.';
        setError(errMsg);
        swalToast(errMsg, 'error');
        return;
      }

      setAdminToken(data.token);
      swalToast(`Welcome, ${data.user?.name || 'Admin'}!`, 'success');
      onLogin(data.user);
    } catch {
      const errMsg = 'Cannot connect to S16B Backend server.';
      setError(errMsg);
      swalToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-backdrop">
      <style>{ADMIN_LOGIN_CSS}</style>
      <div className="admin-card">
        <div className="admin-header">
          <div className="admin-icon-shield">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div className="admin-brand-title">
            S16B <span>ADMIN</span>
          </div>
          <div
            className="small text-info fw-bold text-uppercase mb-2"
            style={{ fontSize: '0.72rem', letterSpacing: '1.5px' }}
          >
            S16B CONTROLLING HUB
          </div>
          <div>
            <span
              className="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1 rounded-pill"
              style={{ fontSize: '0.7rem', fontWeight: 700 }}
            >
              <i className="fa-solid fa-lock me-1"></i> RESTRICTED ACCESS &bull; ADMINS ONLY
            </span>
          </div>
        </div>

        <div className="p-4">
          {error && (
            <div className="alert alert-danger border-0 rounded-3 p-3 small mb-3 bg-danger bg-opacity-25 text-white" role="alert">
              <i className="fa-solid fa-triangle-exclamation me-1 text-danger"></i> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="adminLoginInput" className="form-label small fw-bold" style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                ADMINISTRATOR ID / PHONE / EMAIL
              </label>
              <div className="input-group">
                <span className="input-group-text input-group-admin-text">
                  <i className="fa-solid fa-user-shield"></i>
                </span>
                <input
                  type="text"
                  className="form-control form-control-admin border-start-0"
                  id="adminLoginInput"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Enter User ID, phone, or email"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="adminPasswordInput" className="form-label small fw-bold" style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                SECURITY KEY / PASSWORD
              </label>
              <div className="input-group">
                <span className="input-group-text input-group-admin-text">
                  <i className="fa-solid fa-key"></i>
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  className="form-control form-control-admin border-start-0 border-end-0"
                  id="adminPasswordInput"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                />
                <button
                  type="button"
                  className="input-group-text input-group-admin-text border-start-0"
                  style={{ borderRadius: '0 12px 12px 0' }}
                  onClick={() => setShowPass((v) => !v)}
                >
                  <i className={`fa-regular ${showPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between mb-4">
              <div className="form-check">
                <input
                  className="form-check-input bg-dark border-secondary"
                  type="checkbox"
                  id="rememberAdmin"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <label className="form-check-label text-secondary small" htmlFor="rememberAdmin" style={{ fontSize: '0.8rem' }}>
                  Keep me signed in
                </label>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-admin-submit w-100 mb-3">
              <i className="fa-solid fa-fingerprint me-2"></i>
              {loading ? 'Authenticating...' : 'Authenticate & Enter Hub'}
            </button>
          </form>

          <button
            type="button"
            onClick={fillDemoAdmin}
            className="btn btn-sm btn-outline-info w-100 rounded-pill fw-semibold"
          >
            Fill Demo Admin (admin@s16b.com / password123)
          </button>
        </div>
      </div>
    </div>
  );
}
