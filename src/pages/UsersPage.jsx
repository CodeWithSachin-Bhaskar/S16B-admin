import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BootstrapPagination, BsModal, FlashAlert, fmtIst, fmtMoney } from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm } from '../utils/swal';

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, per_page: 20, total: 0, last_page: 1 });
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', phone: '', password: '', email: '', balance: 0, referral_code: '' });
  const [showCreatePass, setShowCreatePass] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createdCreds, setCreatedCreds] = useState(null);

  const [balanceModalUser, setBalanceModalUser] = useState(null);
  const [balanceForm, setBalanceForm] = useState({ action: 'credit', amount: '', notes: '' });
  const [savingBal, setSavingBal] = useState(false);
  const [msg, setMsg] = useState(null);

  const loadUsers = useCallback(async () => {
    const { ok, data } = await adminFetch(`/api/admin/users?search=${encodeURIComponent(querySearch)}&page=${page}`);
    if (ok && data.success) {
      setUsers(data.users || []);
      if (data.pagination) setPagination(data.pagination);
    }
  }, [querySearch, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const genRandomPass = () => {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let out = '';
    for (let i = 0; i < 8; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
    setCreateForm((p) => ({ ...p, password: out }));
    setShowCreatePass(true);
  };

  const copyCredentials = () => {
    if (!createdCreds) return;
    const text = `S16B Player Credentials\nName: ${createdCreds.name}\nPhone: ${createdCreds.phone}\nPassword: ${createdCreds.password}\nUser ID: #${createdCreds.id}\nBalance: ₹${createdCreds.balance}`;
    navigator.clipboard?.writeText(text);
    setMsg({ type: 'success', text: 'Player credentials copied to clipboard!' });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { ok, data } = await adminFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) {
        setCreatedCreds(data.credentials);
        setCreateOpen(false);
        setCreateForm({ name: '', phone: '', password: '', email: '', balance: 0, referral_code: '' });
        loadUsers();
      }
    } finally {
      setCreating(false);
    }
  };

  const submitBalanceAdjust = async (e) => {
    e.preventDefault();
    if (!balanceModalUser) return;
    setSavingBal(true);
    try {
      const { ok, data } = await adminFetch(`/api/admin/users/${balanceModalUser.id}/balance`, {
        method: 'POST',
        body: JSON.stringify({
          action: balanceForm.action,
          amount: Number(balanceForm.amount),
          notes: balanceForm.notes,
        }),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) {
        setBalanceModalUser(null);
        loadUsers();
      }
    } finally {
      setSavingBal(false);
    }
  };

  const toggleStatus = async (u) => {
    const actText = u.status === 'active' ? 'Ban' : 'Activate';
    const confirmed = await swalConfirm({
      title: `${actText} Player?`,
      text: `Are you sure you want to ${actText.toLowerCase()} player ${u.name}?`,
      confirmText: `Yes, ${actText}`,
      confirmVariant: u.status === 'active' ? 'danger' : 'success',
    });
    if (!confirmed) return;
    const { ok, data } = await adminFetch(`/api/admin/users/${u.id}/toggle-status`, { method: 'POST' });
    setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
    loadUsers();
  };

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Credentials Banner */}
      {createdCreds && (
        <div className="alert alert-success border-success-subtle shadow-sm rounded-0 p-4 mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <h6 className="fw-bold text-success mb-0">
              <i className="fa-solid fa-user-check me-2"></i> New Player Account Created — Credentials Ready
            </h6>
            <div className="d-flex gap-2">
              <button type="button" onClick={copyCredentials} className="btn btn-sm btn-success px-3 fw-bold">
                <i className="fa-regular fa-copy me-1"></i> Copy Credentials
              </button>
              <button type="button" onClick={() => setCreatedCreds(null)} className="btn-close"></button>
            </div>
          </div>
          <div className="bg-white rounded-3 border p-3 font-monospace small">
            Name: <strong>{createdCreds.name}</strong> &bull; Phone: <strong>{createdCreds.phone}</strong> &bull; Password:{' '}
            <strong className="text-danger">{createdCreds.password}</strong> &bull; ID: <strong>#{String(createdCreds.id).slice(-6)}</strong> &bull;{' '}
            Referral: <strong>{createdCreds.referral_code || '-'}</strong> &bull; Balance: <strong>₹{fmtMoney(createdCreds.balance)}</strong>
          </div>
        </div>
      )}

      <div className="card-custom">
        <div className="card-custom-header">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-users text-primary"></i>
              <span>Registered Players</span>
              <span className="badge bg-primary-subtle text-primary rounded-pill small">{pagination.total}</span>
            </h6>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn btn-sm text-white rounded-pill px-3 fw-bold shadow-sm"
              style={{ background: '#0077b6' }}
            >
              <i className="fa-solid fa-user-plus me-1"></i> Create Player Account
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="d-flex gap-2"
          >
            <div className="input-group input-group-sm" style={{ maxWidth: '280px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search name, phone, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-magnifying-glass"></i>
              </button>
              {querySearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setQuerySearch('');
                    setPage(1);
                  }}
                  className="btn btn-outline-secondary"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>S.No.</th>
                <th>Name</th>
                <th>Mobile Phone</th>
                <th>Current Balance</th>
                <th>Total Bets</th>
                <th>Status</th>
                <th>Joined At</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-5 text-muted">
                    <i className="fa-solid fa-users-slash fs-2 d-block mb-2 opacity-50"></i>
                    No players found matching search.
                  </td>
                </tr>
              ) : (
                users.map((u, idx) => (
                  <tr key={u.id}>
                    <td className="font-monospace text-muted">{(pagination.page - 1) * pagination.per_page + idx + 1}</td>
                    <td>
                      <div className="fw-bold text-dark">{u.name}</div>
                      <div className="d-flex align-items-center gap-1 flex-wrap">
                        <span className="badge bg-light text-secondary border font-monospace" style={{ fontSize: '0.68rem' }}>
                          ID: #{String(u.id).slice(-6)}
                        </span>
                        {u.email && <small className="text-muted">{u.email}</small>}
                      </div>
                    </td>
                    <td className="font-monospace fw-bold">{u.phone}</td>
                    <td className="font-monospace fw-bold text-success fs-6">₹{fmtMoney(u.balance)}</td>
                    <td>
                      <span className="badge bg-info-subtle text-info rounded-pill">{u.bets_count ?? 0} Bets</span>
                    </td>
                    <td>
                      {u.status === 'active' ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2">Active</span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-2">Banned</span>
                      )}
                    </td>
                    <td className="text-muted text-nowrap">{fmtIst(u.created_at)}</td>
                    <td className="text-end text-nowrap">
                      <div className="d-inline-flex gap-1">
                        <Link to={`/ledger/${u.id}`} className="btn btn-sm btn-outline-info rounded-pill px-2" title="Player Ledger">
                          <i className="fa-solid fa-file-invoice-dollar"></i>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setBalanceModalUser(u);
                            setBalanceForm({ action: 'credit', amount: '', notes: '' });
                          }}
                          className="btn btn-sm btn-outline-primary rounded-pill px-2"
                          title="Adjust Balance"
                        >
                          <i className="fa-solid fa-wallet me-1"></i> Adjust
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStatus(u)}
                          className={`btn btn-sm rounded-pill px-2 ${u.status === 'active' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          title={u.status === 'active' ? 'Ban Player' : 'Activate Player'}
                        >
                          <i className={`fa-solid ${u.status === 'active' ? 'fa-ban' : 'fa-check'}`}></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-top bg-light">
          <BootstrapPagination pagination={pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>

      {/* Create Player Modal (#createPlayerModal) */}
      <BsModal open={createOpen} title="Create Player Account" iconClass="fa-solid fa-user-plus text-primary" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">Full Name *</label>
            <input
              type="text"
              required
              className="form-control"
              placeholder="e.g. Rahul Sharma"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">Mobile Number *</label>
            <div className="input-group">
              <span className="input-group-text">+91</span>
              <input
                type="text"
                required
                className="form-control font-monospace"
                placeholder="10-digit phone"
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
              />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted d-flex justify-content-between">
              <span>Password *</span>
              <button type="button" onClick={genRandomPass} className="btn btn-link btn-sm p-0 text-decoration-none fw-bold">
                <i className="fa-solid fa-wand-magic-sparkles me-1"></i> Generate Password
              </button>
            </label>
            <div className="input-group">
              <input
                type={showCreatePass ? 'text' : 'password'}
                required
                className="form-control font-monospace"
                placeholder="Min 6 characters"
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              />
              <button type="button" onClick={() => setShowCreatePass((v) => !v)} className="btn btn-outline-secondary">
                <i className={`fa-regular ${showCreatePass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Email (Optional)</label>
              <input
                type="email"
                className="form-control"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Starting Balance (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="form-control font-monospace"
                value={createForm.balance}
                onChange={(e) => setCreateForm({ ...createForm, balance: e.target.value })}
              />
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">Referred By Code (Optional)</label>
            <input
              type="text"
              className="form-control font-monospace text-uppercase"
              placeholder="Referral Code"
              value={createForm.referral_code}
              onChange={(e) => setCreateForm({ ...createForm, referral_code: e.target.value })}
            />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn btn-light rounded-pill px-3">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary rounded-pill px-4 fw-bold">
              {creating ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </BsModal>

      {/* Adjust Balance Modal (#balanceModal) */}
      <BsModal
        open={Boolean(balanceModalUser)}
        title={`Adjust Wallet Balance: ${balanceModalUser?.name || ''}`}
        iconClass="fa-solid fa-wallet text-primary"
        onClose={() => setBalanceModalUser(null)}
      >
        {balanceModalUser && (
          <form onSubmit={submitBalanceAdjust}>
            <div className="alert alert-light border small d-flex justify-content-between mb-3">
              <span>
                Phone: <strong>{balanceModalUser.phone}</strong>
              </span>
              <span>
                Current Balance: <strong className="text-success font-monospace">₹{fmtMoney(balanceModalUser.balance)}</strong>
              </span>
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Action</label>
              <select
                className="form-select fw-bold"
                value={balanceForm.action}
                onChange={(e) => setBalanceForm({ ...balanceForm, action: e.target.value })}
              >
                <option value="credit">+ Credit (Add Funds)</option>
                <option value="debit">- Debit (Deduct Funds)</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Amount (₹) *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="form-control font-monospace fw-bold"
                placeholder="e.g. 500"
                value={balanceForm.amount}
                onChange={(e) => setBalanceForm({ ...balanceForm, amount: e.target.value })}
              />
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Reason / Notes</label>
              <input
                type="text"
                className="form-control"
                placeholder="Bonus, settlement, manual fix..."
                value={balanceForm.notes}
                onChange={(e) => setBalanceForm({ ...balanceForm, notes: e.target.value })}
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" onClick={() => setBalanceModalUser(null)} className="btn btn-light rounded-pill px-3">
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBal}
                className={`btn rounded-pill px-4 fw-bold ${balanceForm.action === 'credit' ? 'btn-success' : 'btn-danger'}`}
              >
                {savingBal ? 'Saving...' : 'Confirm Adjustment'}
              </button>
            </div>
          </form>
        )}
      </BsModal>
    </div>
  );
}
