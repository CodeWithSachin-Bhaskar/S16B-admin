import { useCallback, useEffect, useState } from 'react';
import { BsModal, FlashAlert, fmtIst } from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm } from '../utils/swal';

export function RolesPage() {
  const [data, setData] = useState({ permission_catalog: {}, roles: [], staff: [] });
  const [tab, setTab] = useState('staff');
  const [msg, setMsg] = useState(null);

  // Staff Modals
  const [createStaffOpen, setCreateStaffOpen] = useState(false);
  const [editStaffItem, setEditStaffItem] = useState(null);
  const [staffForm, setStaffForm] = useState({ name: '', username: '', phone: '', email: '', password: '', admin_role_id: '', status: 'active' });
  const [showStaffPass, setShowStaffPass] = useState(false);

  // Role Modals
  const [roleModalMode, setRoleModalMode] = useState(null); // null | { type: 'create' } | { type: 'edit', role }
  const [roleForm, setRoleForm] = useState({ name: '', description: '', permissions: [] });

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/roles');
    if (ok && res.success) setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const allPermKeys = Object.values(data.permission_catalog || {})
    .flat()
    .map((p) => p.key);

  const openCreateRole = () => {
    setRoleForm({ name: '', description: '', permissions: [] });
    setRoleModalMode({ type: 'create' });
  };

  const openEditRole = (role) => {
    setRoleForm({ name: role.name, description: role.description || '', permissions: [...(role.permissions || [])] });
    setRoleModalMode({ type: 'edit', role });
  };

  const togglePerm = (key) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key],
    }));
  };

  const toggleGroupPerms = (perms) => {
    const keys = perms.map((p) => p.key);
    const allIn = keys.every((k) => roleForm.permissions.includes(k));
    setRoleForm((prev) => ({
      ...prev,
      permissions: allIn
        ? prev.permissions.filter((p) => !keys.includes(p))
        : [...new Set([...prev.permissions, ...keys])],
    }));
  };

  const submitRole = async (e) => {
    e.preventDefault();
    if (!roleModalMode) return;
    const isEdit = roleModalMode.type === 'edit';
    const url = isEdit ? `/api/admin/roles/${roleModalMode.role.id}` : '/api/admin/roles';
    const method = isEdit ? 'PUT' : 'POST';
    const { ok, data: res } = await adminFetch(url, { method, body: JSON.stringify(roleForm) });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    if (ok && res.success) {
      setRoleModalMode(null);
      load();
    }
  };

  const deleteRole = async (r) => {
    const confirmed = await swalConfirm({
      title: 'Delete Role?',
      text: `Delete role "${r.name}"?`,
      confirmText: 'Yes, Delete',
      confirmVariant: 'danger',
    });
    if (!confirmed) return;
    const { ok, data: res } = await adminFetch(`/api/admin/roles/${r.id}`, { method: 'DELETE' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const submitStaff = async (e) => {
    e.preventDefault();
    const isEdit = Boolean(editStaffItem);
    const url = isEdit ? `/api/admin/staff/${editStaffItem.id}` : '/api/admin/staff';
    const method = isEdit ? 'PUT' : 'POST';
    const { ok, data: res } = await adminFetch(url, { method, body: JSON.stringify(staffForm) });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    if (ok && res.success) {
      setCreateStaffOpen(false);
      setEditStaffItem(null);
      load();
    }
  };

  const toggleStaffStatus = async (s) => {
    const { ok, data: res } = await adminFetch(`/api/admin/staff/${s.id}/toggle-status`, { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const deleteStaff = async (s) => {
    const confirmed = await swalConfirm({
      title: 'Delete Staff Account?',
      text: `Delete staff account "${s.name}"?`,
      confirmText: 'Yes, Delete',
      confirmVariant: 'danger',
    });
    if (!confirmed) return;
    const { ok, data: res } = await adminFetch(`/api/admin/staff/${s.id}`, { method: 'DELETE' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const activeStaffCount = data.staff.filter((s) => s.status === 'active').length;

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Header matching roles/index.blade.php */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-user-shield text-primary me-2"></i> Staff &amp; Access Control (RBAC)
          </h4>
          <small className="text-muted">Manage administrator roles, permission scopes, and staff accounts.</small>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" onClick={openCreateRole} className="btn btn-outline-primary rounded-pill px-3 fw-bold btn-sm">
            <i className="fa-solid fa-shield-halved me-1"></i> Create New Role
          </button>
          <button
            type="button"
            onClick={() => {
              setEditStaffItem(null);
              setStaffForm({ name: '', username: '', phone: '', email: '', password: '', admin_role_id: '', status: 'active' });
              setCreateStaffOpen(true);
            }}
            className="btn btn-primary rounded-pill px-3 fw-bold btn-sm shadow-sm"
          >
            <i className="fa-solid fa-user-plus me-1"></i> Add Staff Member
          </button>
        </div>
      </div>

      {/* 4 Quick Stat Cards */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Staff Accounts', val: data.staff.length, icon: 'fa-solid fa-users-gear', color: '#0284c7', bg: 'rgba(2,132,199,0.12)' },
          { label: 'Defined Roles', val: data.roles.length, icon: 'fa-solid fa-id-badge', color: '#7c3aed', bg: 'rgba(124,58,237,0.12)' },
          { label: 'Permission Keys', val: allPermKeys.length, icon: 'fa-solid fa-key', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
          { label: 'Active Staff', val: activeStaffCount, icon: 'fa-solid fa-user-check', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
        ].map((st) => (
          <div key={st.label} className="col-sm-6 col-xl-3">
            <div className="stat-card">
              <div>
                <div className="stat-label">{st.label}</div>
                <div className="stat-value font-monospace">{st.val}</div>
              </div>
              <div className="stat-icon" style={{ background: st.bg, color: st.color }}>
                <i className={st.icon}></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Nav Pills Tabs */}
      <ul className="nav nav-pills mb-3 gap-2">
        <li className="nav-item">
          <button
            type="button"
            onClick={() => setTab('staff')}
            className={`nav-link rounded-pill fw-bold px-4 ${tab === 'staff' ? 'active' : 'bg-white border text-dark'}`}
          >
            <i className="fa-solid fa-users me-1"></i> Staff Accounts ({data.staff.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            onClick={() => setTab('roles')}
            className={`nav-link rounded-pill fw-bold px-4 ${tab === 'roles' ? 'active' : 'bg-white border text-dark'}`}
          >
            <i className="fa-solid fa-shield-halved me-1"></i> Roles &amp; Permissions ({data.roles.length})
          </button>
        </li>
      </ul>

      {tab === 'staff' ? (
        <div className="card-custom">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light text-muted">
                <tr>
                  <th>Staff Member</th>
                  <th>User ID / Username</th>
                  <th>Contact Details</th>
                  <th>Assigned Role</th>
                  <th>Account Status</th>
                  <th>Registered</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div
                          className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #0284c7, #6366f1)' }}
                        >
                          {String(s.name || 'A')[0].toUpperCase()}
                        </div>
                        <div className="fw-bold text-dark">{s.name}</div>
                      </div>
                    </td>
                    <td className="font-monospace">@{s.username || '-'}</td>
                    <td>
                      <div>{s.phone || '-'}</div>
                      <small className="text-muted">{s.email || ''}</small>
                    </td>
                    <td>
                      {s.is_super_admin ? (
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle rounded-pill px-2">
                          <i className="fa-solid fa-crown me-1"></i> {s.role_name}
                        </span>
                      ) : s.role_id ? (
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2">
                          <i className="fa-solid fa-shield-halved me-1"></i> {s.role_name}
                        </span>
                      ) : (
                        <span className="badge bg-secondary-subtle text-secondary rounded-pill">No Role Assigned</span>
                      )}
                    </td>
                    <td>
                      {s.status === 'active' ? (
                        <span className="badge bg-success-subtle text-success rounded-pill px-2">Active</span>
                      ) : (
                        <span className="badge bg-danger-subtle text-danger rounded-pill px-2">Suspended</span>
                      )}
                    </td>
                    <td className="text-muted">{fmtIst(s.created_at)}</td>
                    <td className="text-end text-nowrap">
                      <div className="dropdown">
                        <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-2" data-bs-toggle="dropdown">
                          <i className="fa-solid fa-ellipsis-vertical px-1"></i>
                        </button>
                        <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 rounded-3">
                          <li>
                            <button
                              type="button"
                              onClick={() => {
                                setEditStaffItem(s);
                                setStaffForm({
                                  name: s.name,
                                  username: s.username || '',
                                  phone: s.phone || '',
                                  email: s.email || '',
                                  password: '',
                                  admin_role_id: s.role_id || '',
                                  status: s.status || 'active',
                                });
                              }}
                              className="dropdown-item small fw-semibold"
                            >
                              <i className="fa-solid fa-pen me-2 text-primary"></i> Edit Details / Password
                            </button>
                          </li>
                          <li>
                            <button type="button" onClick={() => toggleStaffStatus(s)} className="dropdown-item small fw-semibold">
                              <i className="fa-solid fa-power-off me-2 text-warning"></i>
                              {s.status === 'active' ? 'Suspend Account' : 'Activate Account'}
                            </button>
                          </li>
                          <li><hr className="dropdown-divider" /></li>
                          <li>
                            <button type="button" onClick={() => deleteStaff(s)} className="dropdown-item small fw-semibold text-danger">
                              <i className="fa-solid fa-trash me-2"></i> Delete Staff Account
                            </button>
                          </li>
                        </ul>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {data.roles.map((r) => (
            <div key={r.id} className="col-md-6 col-xl-4">
              <div className="card-custom h-100 mb-0">
                <div className="card-custom-header">
                  <div>
                    <div className="fw-bold text-dark d-flex align-items-center gap-2">
                      <i className={`fa-solid ${r.is_system ? 'fa-crown text-warning' : 'fa-shield-halved text-primary'}`}></i>
                      <span>{r.name}</span>
                    </div>
                    <small className="font-monospace text-muted">{r.slug}</small>
                  </div>
                  <span className={`badge rounded-pill ${r.is_system ? 'bg-warning-subtle text-warning' : 'bg-info-subtle text-info'}`}>
                    {r.is_system ? 'System Default' : 'Custom Role'}
                  </span>
                </div>
                <div className="card-custom-body d-flex flex-column">
                  <p className="small text-muted mb-3">{r.description || 'No description provided.'}</p>
                  <div className="small fw-bold mb-2">
                    Staff Assigned: <span className="badge bg-primary-subtle text-primary rounded-pill">{r.users_count} Users</span>
                  </div>
                  <div className="flex-grow-1 mb-3">
                    {r.slug === 'super-admin' ? (
                      <div className="badge bg-success-subtle text-success rounded-pill px-3 py-2">
                        <i className="fa-solid fa-infinity me-1"></i> Full Super Admin Privileges
                      </div>
                    ) : (
                      <div className="d-flex flex-wrap gap-1">
                        {r.permissions.slice(0, 12).map((pm) => (
                          <span key={pm} className="badge bg-light text-dark border font-monospace" style={{ fontSize: '0.68rem' }}>
                            {pm}
                          </span>
                        ))}
                        {r.permissions.length > 12 && (
                          <span className="badge bg-secondary rounded-pill">+{r.permissions.length - 12} more</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="d-flex gap-2 pt-2 border-top">
                    <button type="button" onClick={() => openEditRole(r)} className="btn btn-sm btn-outline-primary rounded-pill flex-grow-1 fw-bold">
                      <i className="fa-solid fa-pen me-1"></i> Edit Permissions
                    </button>
                    {!r.is_system && r.users_count === 0 && (
                      <button type="button" onClick={() => deleteRole(r)} className="btn btn-sm btn-outline-danger rounded-pill px-3">
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Staff Modal */}
      <BsModal
        open={createStaffOpen || Boolean(editStaffItem)}
        title={editStaffItem ? `Edit Staff: ${editStaffItem.name}` : 'Add Staff Member'}
        iconClass="fa-solid fa-user-plus text-primary"
        onClose={() => {
          setCreateStaffOpen(false);
          setEditStaffItem(null);
        }}
      >
        <form onSubmit={submitStaff}>
          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Full Name *</label>
              <input type="text" required className="form-control" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Username</label>
              <input type="text" className="form-control font-monospace" value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Phone</label>
              <input type="text" className="form-control font-monospace" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label fw-bold small text-muted">Email</label>
              <input type="email" className="form-control" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">
              {editStaffItem ? 'New Password (leave blank to keep current)' : 'Password *'}
            </label>
            <div className="input-group">
              <input
                type={showStaffPass ? 'text' : 'password'}
                required={!editStaffItem}
                className="form-control"
                value={staffForm.password}
                onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
              />
              <button type="button" onClick={() => setShowStaffPass((v) => !v)} className="btn btn-outline-secondary">
                <i className={`fa-regular ${showStaffPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className={editStaffItem ? 'col-md-6' : 'col-12'}>
              <label className="form-label fw-bold small text-muted">Assign Role</label>
              <select className="form-select" value={staffForm.admin_role_id} onChange={(e) => setStaffForm({ ...staffForm, admin_role_id: e.target.value })}>
                <option value="">Super Admin (Default)</option>
                {data.roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            {editStaffItem && (
              <div className="col-md-6">
                <label className="form-label fw-bold small text-muted">Account Status</label>
                <select className="form-select" value={staffForm.status} onChange={(e) => setStaffForm({ ...staffForm, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCreateStaffOpen(false);
                setEditStaffItem(null);
              }}
              className="btn btn-light rounded-pill px-3"
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
              {editStaffItem ? 'Update Staff' : 'Add Staff'}
            </button>
          </div>
        </form>
      </BsModal>

      {/* Create / Edit Role Modal (modal-xl) */}
      <BsModal
        open={Boolean(roleModalMode)}
        title={roleModalMode?.type === 'edit' ? `Edit Role: ${roleModalMode.role.name}` : 'Create New Role'}
        iconClass="fa-solid fa-shield-halved text-primary"
        sizeClass="modal-xl"
        onClose={() => setRoleModalMode(null)}
      >
        {roleModalMode && (
          <form onSubmit={submitRole}>
            {roleModalMode.role?.is_system && (
              <div className="alert alert-warning small">
                <i className="fa-solid fa-crown me-1"></i> System role names cannot be altered, and Super Admin keeps full access.
              </div>
            )}
            <div className="row g-3 mb-3">
              <div className="col-md-5">
                <label className="form-label fw-bold small text-muted">Role Name *</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(roleModalMode.role?.is_system)}
                  className="form-control"
                  value={roleForm.name}
                  onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                />
              </div>
              <div className="col-md-7">
                <label className="form-label fw-bold small text-muted">Description</label>
                <input
                  type="text"
                  className="form-control"
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                />
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small text-dark">Granted Permissions ({roleForm.permissions.length})</span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  onClick={() => setRoleForm((p) => ({ ...p, permissions: allPermKeys }))}
                  className="btn btn-xs btn-outline-primary py-1 px-2 small fw-bold"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setRoleForm((p) => ({ ...p, permissions: [] }))}
                  className="btn btn-xs btn-outline-secondary py-1 px-2 small fw-bold"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="row g-3 mb-4" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
              {Object.entries(data.permission_catalog || {}).map(([group, perms]) => (
                <div key={group} className="col-md-6">
                  <div className="card border rounded-3 h-100">
                    <div className="card-header bg-light py-2 px-3 d-flex justify-content-between align-items-center">
                      <span className="fw-bold small text-dark">{group}</span>
                      <button
                        type="button"
                        onClick={() => toggleGroupPerms(perms)}
                        className="btn btn-link btn-sm p-0 text-decoration-none fw-bold small"
                      >
                        Select Group
                      </button>
                    </div>
                    <div className="card-body p-3">
                      <div className="row g-2 small">
                        {perms.map((p) => (
                          <div key={p.key} className="col-sm-6">
                            <label className="d-flex align-items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                className="form-check-input mt-0"
                                checked={roleForm.permissions.includes(p.key)}
                                onChange={() => togglePerm(p.key)}
                              />
                              <span>{p.label}</span>
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" onClick={() => setRoleModalMode(null)} className="btn btn-light rounded-pill px-3">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
                {roleModalMode.type === 'edit' ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </form>
        )}
      </BsModal>
    </div>
  );
}
