import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BootstrapPagination, BsModal, FlashAlert, fmtIst, fmtMoney, ImageLightboxModal, uploadUrl } from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm } from '../utils/swal';

const PRESET_DEPOSIT_REASONS = [
  'Invalid or duplicate UTR / Reference number',
  'Payment screenshot unclear or edited',
  'Amount paid does not match requested amount',
  'Transaction not received in merchant account',
];

export function DepositsPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(() => searchParams.get('status') || 'all');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);

  const [deposits, setDeposits] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, per_page: 20, total: 0, last_page: 1 });
  const [msg, setMsg] = useState(null);

  const [proofModal, setProofModal] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState(PRESET_DEPOSIT_REASONS[0]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const { ok, data } = await adminFetch(
      `/api/admin/payments/deposits?status=${status}&search=${encodeURIComponent(querySearch)}&page=${page}`
    );
    if (ok && data.success) {
      setDeposits(data.deposits || []);
      setPendingCount(Number(data.pending_count || 0));
      if (data.pagination) setPagination(data.pagination);
    }
  }, [status, querySearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (d) => {
    const confirmed = await swalConfirm({
      title: 'Approve Deposit?',
      text: `Approve deposit of ₹${fmtMoney(d.amount)} for ${d.user?.name || 'User'} and credit wallet?`,
      confirmText: 'Yes, Approve',
      icon: 'question',
      confirmVariant: 'success',
    });
    if (!confirmed) return;
    const { ok, data } = await adminFetch(`/api/admin/payments/deposits/${d._id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ notes: 'Approved by admin' }),
    });
    setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
    load();
  };

  const submitReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      const { ok, data } = await adminFetch(`/api/admin/payments/deposits/${rejectTarget._id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason }),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) {
        setRejectTarget(null);
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const pills = [
    { key: 'all', label: 'All', activeCls: 'btn-dark', inactiveCls: 'btn-outline-secondary' },
    { key: 'pending', label: 'Pending', activeCls: 'btn-warning text-dark', inactiveCls: 'btn-outline-warning text-dark', count: pendingCount },
    { key: 'approved', label: 'Approved', activeCls: 'btn-success', inactiveCls: 'btn-outline-success' },
    { key: 'rejected', label: 'Rejected', activeCls: 'btn-danger', inactiveCls: 'btn-outline-danger' },
  ];

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      <div className="card-custom">
        <div className="card-custom-header">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-money-bill-transfer text-primary"></i>
              <span>Deposit Requests Queue</span>
            </h6>
            <div className="d-flex gap-1 flex-wrap">
              {pills.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setStatus(p.key);
                    setPage(1);
                  }}
                  className={`btn btn-sm rounded-pill fw-bold ${status === p.key ? p.activeCls : p.inactiveCls}`}
                >
                  {p.label}
                  {p.count > 0 && <span className="badge bg-danger ms-1">{p.count}</span>}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="input-group input-group-sm"
            style={{ maxWidth: '280px' }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Search UTR, phone, name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <i className="fa-solid fa-magnifying-glass"></i>
            </button>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Txn ID</th>
                <th>Player</th>
                <th>Amount</th>
                <th>UTR / Ref Number</th>
                <th>QR / Method</th>
                <th>Payment Proof</th>
                <th>Submitted At</th>
                <th>Status</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-5 text-muted">
                    <i className="fa-solid fa-inbox fs-1 d-block mb-2 opacity-50"></i>
                    No deposits found for this filter.
                  </td>
                </tr>
              ) : (
                deposits.map((d) => (
                  <tr key={d._id}>
                    <td className="font-monospace fw-bold text-muted">#{String(d._id).slice(-6)}</td>
                    <td>
                      {d.user?._id ? (
                        <Link to={`/ledger/${d.user._id}`} className="fw-bold text-dark text-decoration-none">
                          {d.user.name}
                        </Link>
                      ) : (
                        <span className="fw-bold">User</span>
                      )}
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        <i className="fa-solid fa-phone me-1"></i> {d.user?.phone || '-'}
                      </div>
                      <div className="text-success font-monospace" style={{ fontSize: '0.7rem' }}>
                        Current Bal: ₹{fmtMoney(d.user?.balance || 0)}
                      </div>
                    </td>
                    <td className="font-monospace fw-bold text-success fs-6">+₹{fmtMoney(d.amount)}</td>
                    <td>
                      <span className="badge bg-light text-dark border font-monospace">{d.utrNumber || 'N/A'}</span>
                    </td>
                    <td>
                      <span className="badge bg-primary-subtle text-primary rounded-pill px-2">
                        <i className="fa-solid fa-qrcode me-1"></i> {d.paymentMethod || 'UPI'}
                      </span>
                      {d.accountDetails && (
                        <div className="text-muted text-truncate mt-1" style={{ maxWidth: '140px', fontSize: '0.7rem' }}>
                          {d.accountDetails}
                        </div>
                      )}
                    </td>
                    <td>
                      {d.screenshotPath ? (
                        <button
                          type="button"
                          onClick={() =>
                            setProofModal({
                              src: uploadUrl(d.screenshotPath),
                              title: `Payment Proof • UTR: ${d.utrNumber || 'N/A'} • ₹${fmtMoney(d.amount)}`,
                            })
                          }
                          className="btn btn-sm btn-outline-info rounded-pill px-3 fw-bold"
                        >
                          <i className="fa-solid fa-image me-1"></i> View Proof
                        </button>
                      ) : (
                        <span className="text-muted">No Proof</span>
                      )}
                    </td>
                    <td className="text-muted text-nowrap">{fmtIst(d.createdAt)}</td>
                    <td>
                      {d.status === 'approved' || d.status === 'completed' ? (
                        <span className="badge bg-success-subtle text-success rounded-pill px-2">
                          <i className="fa-solid fa-check me-1"></i> Approved
                        </span>
                      ) : d.status === 'rejected' ? (
                        <span className="badge bg-danger-subtle text-danger rounded-pill px-2" title={d.adminNotes || ''}>
                          <i className="fa-solid fa-xmark me-1"></i> Rejected
                        </span>
                      ) : (
                        <span className="badge bg-warning-subtle text-warning rounded-pill px-2">
                          <i className="fa-solid fa-hourglass-half me-1"></i> Pending Review
                        </span>
                      )}
                    </td>
                    <td className="text-end text-nowrap">
                      {d.status === 'pending' ? (
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => approve(d)}
                            className="btn btn-sm btn-success rounded-pill px-3 fw-bold"
                            title="Approve & Credit"
                          >
                            <i className="fa-solid fa-check me-1"></i> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(d);
                              setRejectReason(PRESET_DEPOSIT_REASONS[0]);
                            }}
                            className="btn btn-sm btn-outline-danger rounded-pill px-2"
                            title="Reject Deposit"
                          >
                            <i className="fa-solid fa-xmark"></i>
                          </button>
                        </div>
                      ) : (
                        <span className="text-muted small">Reviewed</span>
                      )}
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

      {/* Reject Deposit Modal */}
      <BsModal
        open={Boolean(rejectTarget)}
        title="Reject Deposit Request"
        iconClass="fa-solid fa-triangle-exclamation"
        headerClass="bg-danger text-white"
        onClose={() => setRejectTarget(null)}
      >
        {rejectTarget && (
          <form onSubmit={submitReject}>
            <div className="alert alert-light border small mb-3">
              Player: <strong>{rejectTarget.user?.name || 'User'}</strong> &bull; Amount:{' '}
              <strong>₹{fmtMoney(rejectTarget.amount)}</strong> &bull; UTR:{' '}
              <strong className="font-monospace">{rejectTarget.utrNumber || 'N/A'}</strong>
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Quick Preset Reason</label>
              <select
                className="form-select form-select-sm mb-2"
                onChange={(e) => {
                  if (e.target.value) setRejectReason(e.target.value);
                }}
              >
                {PRESET_DEPOSIT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <label className="form-label fw-bold small text-muted">Rejection Reason *</label>
              <textarea
                rows={3}
                required
                className="form-control"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn btn-light rounded-pill px-3">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-danger rounded-pill px-4 fw-bold">
                {submitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}
      </BsModal>

      <ImageLightboxModal src={proofModal?.src} title={proofModal?.title} onClose={() => setProofModal(null)} />
    </div>
  );
}

export function WithdrawalsPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(() => searchParams.get('status') || 'all');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, per_page: 20, total: 0, last_page: 1 });
  const [msg, setMsg] = useState(null);

  const [imgModal, setImgModal] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveForm, setApproveForm] = useState({ utr_number: '', notes: 'Paid by admin' });
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('Invalid bank/UPI details or QR unclear');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const { ok, data } = await adminFetch(
      `/api/admin/payments/withdrawals?status=${status}&search=${encodeURIComponent(querySearch)}&page=${page}`
    );
    if (ok && data.success) {
      setRows(data.withdrawals || []);
      setPendingCount(Number(data.pending_count || 0));
      if (data.pagination) setPagination(data.pagination);
    }
  }, [status, querySearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const submitApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setSubmitting(true);
    try {
      const { ok, data } = await adminFetch(`/api/admin/payments/withdrawals/${approveTarget._id}/approve`, {
        method: 'POST',
        body: JSON.stringify({
          utr_number: approveForm.utr_number.trim(),
          notes: approveForm.notes.trim() || 'Paid by admin',
        }),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) {
        setApproveTarget(null);
        setApproveForm({ utr_number: '', notes: 'Paid by admin' });
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const submitReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      const { ok, data } = await adminFetch(`/api/admin/payments/withdrawals/${rejectTarget._id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason }),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) {
        setRejectTarget(null);
        load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const pills = [
    { key: 'all', label: 'All', activeCls: 'btn-dark', inactiveCls: 'btn-outline-secondary' },
    { key: 'pending', label: 'Pending', activeCls: 'btn-warning text-dark', inactiveCls: 'btn-outline-warning text-dark', count: pendingCount },
    { key: 'approved', label: 'Approved', activeCls: 'btn-success', inactiveCls: 'btn-outline-success' },
    { key: 'rejected', label: 'Rejected', activeCls: 'btn-danger', inactiveCls: 'btn-outline-danger' },
  ];

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      <div className="card-custom">
        <div className="card-custom-header">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-arrow-up-from-bracket text-warning"></i>
              <span>Withdrawal Requests Queue</span>
            </h6>
            <div className="d-flex gap-1 flex-wrap">
              {pills.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    setStatus(p.key);
                    setPage(1);
                  }}
                  className={`btn btn-sm rounded-pill fw-bold ${status === p.key ? p.activeCls : p.inactiveCls}`}
                >
                  {p.label}
                  {p.count > 0 && <span className="badge bg-danger ms-1">{p.count}</span>}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="input-group input-group-sm"
            style={{ maxWidth: '280px' }}
          >
            <input
              type="text"
              className="form-control"
              placeholder="Search phone, name, UTR, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              <i className="fa-solid fa-magnifying-glass"></i>
            </button>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Txn ID</th>
                <th>Player Details</th>
                <th>Amount to Pay</th>
                <th>Player QR Code</th>
                <th>UPI / Account</th>
                <th>Requested At</th>
                <th>Status</th>
                <th className="text-end">Payment Proof / Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-5 text-muted">
                    <i className="fa-solid fa-inbox fs-1 d-block mb-2 opacity-50"></i>
                    No withdrawal requests found.
                  </td>
                </tr>
              ) : (
                rows.map((w) => (
                  <tr key={w._id}>
                    <td className="font-monospace fw-bold text-muted">#{String(w._id).slice(-6)}</td>
                    <td>
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="fw-bold text-dark text-decoration-none">
                          {w.user.name}
                        </Link>
                      ) : (
                        <span className="fw-bold">User</span>
                      )}
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        <i className="fa-solid fa-phone me-1"></i> {w.user?.phone || '-'}
                      </div>
                      <div className="text-muted font-monospace" style={{ fontSize: '0.7rem' }}>
                        Bal: ₹{fmtMoney(w.user?.balance || 0)}
                      </div>
                    </td>
                    <td className="font-monospace fw-bold text-danger fs-6">₹{fmtMoney(w.amount)}</td>
                    <td>
                      {w.userQrPath ? (
                        <button
                          type="button"
                          onClick={() =>
                            setImgModal({
                              src: uploadUrl(w.userQrPath),
                              title: `Player UPI QR • ${w.user?.name || 'User'}`,
                              subtitle: `Payable Amount: ₹${fmtMoney(w.amount)} • ${w.accountDetails || ''}`,
                            })
                          }
                          className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold"
                        >
                          <i className="fa-solid fa-qrcode me-1"></i> Scan Player QR
                        </button>
                      ) : (
                        <span className="text-muted">No QR Uploaded</span>
                      )}
                    </td>
                    <td>
                      {w.accountNumber || w.accountHolderName ? (
                        <div>
                          <div className="fw-bold text-dark">
                            <i className="fa-solid fa-building-columns text-primary me-1"></i> {w.accountNumber || '-'}
                          </div>
                          <small className="text-muted">
                            {w.accountHolderName || '-'} | IFSC: <span className="font-monospace">{w.ifscCode || '-'}</span>
                          </small>
                        </div>
                      ) : (
                        <span className="badge bg-light text-dark border">{w.accountDetails || 'UPI QR'}</span>
                      )}
                    </td>
                    <td className="text-muted text-nowrap">{fmtIst(w.createdAt)}</td>
                    <td>
                      {w.status === 'approved' ? (
                        <div>
                          <span className="badge bg-success-subtle text-success rounded-pill px-2">
                            <i className="fa-solid fa-check me-1"></i> Paid &amp; Approved
                          </span>
                          {w.reviewedBy?.name && (
                            <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                              by {w.reviewedBy.name}
                            </div>
                          )}
                        </div>
                      ) : w.status === 'rejected' ? (
                        <span className="badge bg-danger-subtle text-danger rounded-pill px-2">
                          <i className="fa-solid fa-xmark me-1"></i> Rejected (Refunded)
                        </span>
                      ) : (
                        <span className="badge bg-warning-subtle text-warning rounded-pill px-2">
                          <i className="fa-solid fa-hourglass-half me-1"></i> Pending Payment
                        </span>
                      )}
                    </td>
                    <td className="text-end text-nowrap">
                      {w.status === 'pending' ? (
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setApproveTarget(w);
                              setApproveForm({ utr_number: '', notes: 'Paid by admin' });
                            }}
                            className="btn btn-sm btn-success px-3 fw-bold"
                          >
                            <i className="fa-solid fa-check me-1"></i> Approve &amp; Pay
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(w);
                              setRejectReason('Invalid bank/UPI details or QR unclear');
                            }}
                            className="btn btn-sm btn-outline-danger rounded-pill px-2"
                          >
                            <i className="fa-solid fa-xmark"></i> Reject
                          </button>
                        </div>
                      ) : w.status === 'approved' ? (
                        <span className="text-success fw-bold">
                          <i className="fa-solid fa-check-double me-1"></i> Completed{w.utrNumber ? ` (${w.utrNumber})` : ''}
                        </span>
                      ) : (
                        <span className="text-muted text-truncate d-inline-block" style={{ maxWidth: '150px' }}>
                          {w.adminNotes || 'Rejected'}
                        </span>
                      )}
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

      {/* Approve & Mark Paid Modal */}
      <BsModal
        open={Boolean(approveTarget)}
        title="Approve Withdrawal & Mark Paid"
        iconClass="fa-solid fa-circle-check text-success"
        onClose={() => setApproveTarget(null)}
      >
        {approveTarget && (
          <form onSubmit={submitApprove}>
            <div className="alert alert-light border small mb-3">
              <div>
                Player: <strong>{approveTarget.user?.name || 'User'}</strong> ({approveTarget.user?.phone})
              </div>
              <div>
                Payable Amount: <strong className="text-danger fs-6 font-monospace">₹{fmtMoney(approveTarget.amount)}</strong>
              </div>
              {(approveTarget.accountNumber || approveTarget.accountDetails) && (
                <div className="mt-1 pt-1 border-top">
                  <i className="fa-solid fa-building-columns text-primary me-1"></i>
                  {[approveTarget.accountHolderName, approveTarget.accountNumber, approveTarget.ifscCode, approveTarget.accountDetails]
                    .filter(Boolean)
                    .join(' • ')}
                </div>
              )}
              {approveTarget.userQrPath && (
                <div className="text-center mt-2 p-2 bg-white border">
                  <img
                    src={uploadUrl(approveTarget.userQrPath)}
                    alt="Player QR"
                    className="img-fluid"
                    style={{ maxHeight: '140px' }}
                  />
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Payout UTR / Ref No. (Optional)</label>
              <input
                type="text"
                className="form-control font-monospace"
                placeholder="e.g. 428910293844"
                value={approveForm.utr_number}
                onChange={(e) => setApproveForm((p) => ({ ...p, utr_number: e.target.value }))}
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Admin Notes</label>
              <input
                type="text"
                className="form-control"
                value={approveForm.notes}
                onChange={(e) => setApproveForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" onClick={() => setApproveTarget(null)} className="btn btn-light rounded-pill px-3">
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn text-white rounded-pill px-4 fw-bold"
                style={{ background: '#10b981', border: 'none' }}
              >
                {submitting ? 'Confirming...' : 'Confirm & Mark Paid'}
              </button>
            </div>
          </form>
        )}
      </BsModal>

      {/* Reject & Refund Modal (#rejectWithdrawModal) */}
      <BsModal
        open={Boolean(rejectTarget)}
        title="Reject Withdrawal & Refund Balance"
        iconClass="fa-solid fa-triangle-exclamation"
        headerClass="bg-danger text-white"
        onClose={() => setRejectTarget(null)}
      >
        {rejectTarget && (
          <form onSubmit={submitReject}>
            <div className="alert alert-danger-subtle border border-danger-subtle small mb-3">
              <i className="fa-solid fa-circle-exclamation text-danger me-1"></i> Rejecting will immediately refund{' '}
              <strong>₹{fmtMoney(rejectTarget.amount)}</strong> back to <strong>{rejectTarget.user?.name}</strong>&apos;s wallet.
            </div>
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted">Rejection Reason *</label>
              <textarea
                rows={3}
                required
                className="form-control"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn btn-light rounded-pill px-3">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn btn-danger rounded-pill px-4 fw-bold">
                <i className="fa-solid fa-arrow-rotate-left me-1"></i>
                {submitting ? 'Refunding...' : 'Reject & Refund Balance'}
              </button>
            </div>
          </form>
        )}
      </BsModal>

      <ImageLightboxModal src={imgModal?.src} title={imgModal?.title} subtitle={imgModal?.subtitle} onClose={() => setImgModal(null)} />
    </div>
  );
}
