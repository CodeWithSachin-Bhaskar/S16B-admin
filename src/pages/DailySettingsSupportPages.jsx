import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BootstrapPagination,
  FlashAlert,
  fmtIst,
  fmtIstTime,
  fmtMoney,
  ImageLightboxModal,
  uploadUrl,
} from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm, swalToast } from '../utils/swal';

const PLAYER_URL = import.meta.env.VITE_PLAYER_URL || 'http://localhost:5173';

export function DailyLedgerPage() {
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const [txType, setTxType] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ summary: {}, recent_days: [], pagination: { page: 1, per_page: 25, total: 0, last_page: 1 }, transactions: [] });
  const [preview, setPreview] = useState(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      date,
      type: txType,
      status,
      page: String(page),
      ...(querySearch && { search: querySearch }),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/payments/daily?${params.toString()}`);
    if (ok && res.success) setData(res);
  }, [date, txType, status, page, querySearch]);

  useEffect(() => {
    load();
  }, [load]);

  const setQuickDay = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setDate(d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
    setPage(1);
  };

  const s = data.summary || {};
  const isToday = data.today === date;

  return (
    <div>
      {/* Top Header */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-calendar-days text-primary me-2"></i> Daily-to-Daily Transaction Detail
          </h4>
          <small className="text-muted">Complete day-wise breakdown of deposits, withdrawals, wagers, wins &amp; net gaming profit.</small>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/payments/deposits" className="btn btn-sm btn-outline-success rounded-pill px-3 fw-bold">
            Deposits Queue
          </Link>
          <Link to="/payments/withdrawals" className="btn btn-sm btn-outline-warning text-dark rounded-pill px-3 fw-bold">
            Withdrawals Queue
          </Link>
          <Link to="/payments/settings" className="btn btn-sm btn-outline-info rounded-pill px-3 fw-bold">
            Limits &amp; QR
          </Link>
        </div>
      </div>

      {/* Hero Summary Card */}
      <div
        className="card border-0 shadow-sm rounded-4 mb-4 text-white overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #09192f 0%, #0e2a50 100%)' }}
      >
        <div className="card-body p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-info text-dark rounded-pill px-3 py-1 fw-bold">
                <i className="fa-regular fa-calendar-check me-1"></i> Active Day: {date}
              </span>
              {isToday && <span className="badge bg-success rounded-pill px-2">TODAY</span>}
            </div>
            <div className="d-flex gap-2">
              <button type="button" onClick={() => setQuickDay(0)} className="btn btn-sm btn-outline-light rounded-pill px-3 fw-bold">
                Today
              </button>
              <button type="button" onClick={() => setQuickDay(-1)} className="btn btn-sm btn-outline-light rounded-pill px-3 fw-bold">
                Yesterday
              </button>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-sm-6 col-lg-3">
              <div className="p-3 rounded-3 h-100" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                <div className="small text-white-50 fw-bold text-uppercase">Approved Deposits</div>
                <div className="fs-4 fw-bold font-monospace text-success mt-1">₹{fmtMoney(s.deposits)}</div>
                <div className="small text-white-50 mt-1">
                  {s.approved_deposits_count || 0} successful
                  {s.pending_deposits_count > 0 && (
                    <span className="badge bg-warning text-dark ms-2">{s.pending_deposits_count} Pending</span>
                  )}
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="p-3 rounded-3 h-100" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)' }}>
                <div className="small text-white-50 fw-bold text-uppercase">Paid Withdrawals</div>
                <div className="fs-4 fw-bold font-monospace text-warning mt-1">₹{fmtMoney(s.withdrawals)}</div>
                <div className="small text-white-50 mt-1">
                  {s.approved_withdrawals_count || 0} approved
                  {s.pending_withdrawals_count > 0 && (
                    <span className="badge bg-danger ms-2">{s.pending_withdrawals_count} Pending</span>
                  )}
                </div>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="p-3 rounded-3 h-100" style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.25)' }}>
                <div className="small text-white-50 fw-bold text-uppercase">Bets Placed (Wagered)</div>
                <div className="fs-4 fw-bold font-monospace text-info mt-1">₹{fmtMoney(s.bets_placed)}</div>
                <div className="small text-white-50 mt-1">{s.bets_placed_count || 0} wagers</div>
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <div className="p-3 rounded-3 h-100" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <div className="small text-white-50 fw-bold text-uppercase">Player Wins (Payouts)</div>
                <div className="fs-4 fw-bold font-monospace text-danger mt-1">₹{fmtMoney(s.bets_won)}</div>
                <div className="small text-white-50 mt-1">{s.bets_won_count || 0} winning tickets</div>
              </div>
            </div>
          </div>

          <div className="row g-3 mt-1">
            <div className="col-md-6">
              <div className="p-2 px-3 rounded-3 bg-white bg-opacity-10 d-flex justify-content-between align-items-center small">
                <span className="fw-bold text-white-50">NET CASH INFLOW (Deposits - Withdrawals)</span>
                <strong className={`fs-6 font-monospace ${(s.net_cash_flow || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                  {(s.net_cash_flow || 0) >= 0 ? '+₹' : '-₹'}
                  {fmtMoney(Math.abs(s.net_cash_flow || 0))}
                </strong>
              </div>
            </div>
            <div className="col-md-6">
              <div className="p-2 px-3 rounded-3 bg-white bg-opacity-10 d-flex justify-content-between align-items-center small">
                <span className="fw-bold text-white-50">GROSS GAMING REVENUE (Bets - Payouts)</span>
                <strong className={`fs-6 font-monospace ${(s.net_gaming_revenue || 0) >= 0 ? 'text-info' : 'text-danger'}`}>
                  {(s.net_gaming_revenue || 0) >= 0 ? '+₹' : '-₹'}
                  {fmtMoney(Math.abs(s.net_gaming_revenue || 0))}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Past 14 Days Summary Breakdown */}
      <div className="card border-0 shadow-sm rounded-4 mb-4 overflow-hidden">
        <div className="card-header bg-white py-3 px-4 border-bottom">
          <h6 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-chart-line text-primary me-2"></i> Past 14 Days Summary Breakdown
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Date</th>
                <th>Approved Deposits</th>
                <th>Paid Withdrawals</th>
                <th>Bets Wagered</th>
                <th>Payouts Won</th>
                <th>Net Game Profit</th>
                <th>Total Activities</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_days || []).map((d) => (
                <tr key={d.date} className={d.date === date ? 'table-primary bg-opacity-25 fw-bold' : ''}>
                  <td className="font-monospace">
                    {d.date} {d.date === date && <span className="badge bg-primary ms-1">Active</span>}
                  </td>
                  <td className="font-monospace text-success">₹{fmtMoney(d.deposits)}</td>
                  <td className="font-monospace text-warning">₹{fmtMoney(d.withdrawals)}</td>
                  <td className="font-monospace text-primary">₹{fmtMoney(d.bets_placed)}</td>
                  <td className="font-monospace text-danger">₹{fmtMoney(d.bets_won)}</td>
                  <td className={`font-monospace fw-bold ${d.net_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                    ₹{fmtMoney(d.net_profit)}
                  </td>
                  <td>
                    <span className="badge bg-secondary-subtle text-dark rounded-pill">{d.count}</span>
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      onClick={() => {
                        setDate(d.date);
                        setPage(1);
                      }}
                      className="btn btn-sm btn-outline-primary rounded-pill px-3"
                    >
                      <i className="fa-solid fa-eye me-1"></i> View Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="row g-2 align-items-center"
          >
            <div className="col-md-3">
              <input type="date" className="form-control form-control-sm font-monospace" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
            </div>
            <div className="col-md-3">
              <select className="form-select form-select-sm" value={txType} onChange={(e) => { setTxType(e.target.value); setPage(1); }}>
                <option value="all">All Types</option>
                <option value="deposit">Deposits</option>
                <option value="withdrawal">Withdrawals</option>
                <option value="bet_placed">Bets Placed</option>
                <option value="bet_won">Bets Won</option>
                <option value="admin_adjustment">Admin Adjustments</option>
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select form-select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="col-md-3">
              <input type="text" className="form-control form-control-sm" placeholder="Name, phone, UTR, note..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="col-md-1 d-flex gap-1">
              <button type="submit" className="btn btn-sm btn-primary flex-grow-1" title="Filter">
                <i className="fa-solid fa-filter"></i>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('all');
                  setStatus('all');
                  setSearch('');
                  setQuerySearch('');
                  setPage(1);
                }}
                className="btn btn-sm btn-outline-secondary"
                title="Reset"
              >
                <i className="fa-solid fa-rotate-left"></i>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Daily Ledger Table */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-header bg-white py-3 px-4 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
          <h6 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-receipt text-primary me-2"></i> Transactions Ledger for {date}
          </h6>
          <span className="badge bg-primary-subtle text-primary rounded-pill">{data.pagination?.total || 0} transactions</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>ID &amp; Time</th>
                <th>User</th>
                <th>Type</th>
                <th>Reference / Description</th>
                <th>Amount</th>
                <th>Balance Trail</th>
                <th>Status</th>
                <th className="text-end">Proof</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-5 text-muted">
                    <i className="fa-solid fa-inbox fs-1 d-block mb-2 opacity-50"></i>
                    No transactions recorded for {date}.
                  </td>
                </tr>
              ) : (
                data.transactions.map((t) => {
                  const isDebit =
                    t.type === 'withdrawal' ||
                    t.type === 'bet_placed' ||
                    (t.type === 'admin_adjustment' && Number(t.balanceAfter) < Number(t.balanceBefore));
                  const proofUrl = t.screenshotPath
                    ? uploadUrl(t.screenshotPath)
                    : t.adminProofPath
                      ? uploadUrl(t.adminProofPath)
                      : t.userQrPath
                        ? uploadUrl(t.userQrPath)
                        : '';
                  return (
                    <tr key={t._id}>
                      <td>
                        <div className="font-monospace fw-bold">#TXN-{String(t._id).slice(-6)}</div>
                        <small className="text-muted font-monospace">{fmtIstTime(t.createdAt)}</small>
                      </td>
                      <td>
                        {t.user?._id ? (
                          <Link to={`/ledger/${t.user._id}`} className="fw-bold text-dark text-decoration-none">
                            {t.user.name}
                          </Link>
                        ) : (
                          <span className="fw-bold">User</span>
                        )}
                        <div className="text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                          {t.user?.phone || '-'}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill text-uppercase ${
                            t.type === 'deposit'
                              ? 'bg-success-subtle text-success'
                              : t.type === 'withdrawal'
                                ? 'bg-warning-subtle text-warning'
                                : t.type === 'bet_placed'
                                  ? 'bg-info-subtle text-info'
                                  : t.type === 'bet_won'
                                    ? 'bg-primary-subtle text-primary'
                                    : 'bg-secondary-subtle text-secondary'
                          }`}
                        >
                          {t.type}
                        </span>
                      </td>
                      <td>
                        <div>{t.adminNotes || t.notes || '-'}</div>
                        {t.utrNumber && <span className="badge bg-light text-dark border font-monospace">UTR: {t.utrNumber}</span>}
                      </td>
                      <td className={`font-monospace fw-bold ${isDebit ? 'text-danger' : 'text-success'}`}>
                        {isDebit ? '-₹' : '+₹'}
                        {fmtMoney(t.amount)}
                      </td>
                      <td className="font-monospace text-muted">
                        ₹{fmtMoney(t.balanceBefore)} &rarr; <strong className="text-dark">₹{fmtMoney(t.balanceAfter)}</strong>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill ${
                            ['completed', 'approved'].includes(t.status)
                              ? 'bg-success-subtle text-success'
                              : t.status === 'rejected'
                                ? 'bg-danger-subtle text-danger'
                                : 'bg-warning-subtle text-warning'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="text-end">
                        {proofUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreview({ src: proofUrl, title: `Transaction Proof #${String(t._id).slice(-6)}` })}
                            className="btn btn-sm btn-outline-info rounded-pill px-2"
                          >
                            <i className="fa-solid fa-image"></i>
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="card-footer bg-light py-3 px-4">
          <BootstrapPagination pagination={data.pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>

      <ImageLightboxModal src={preview?.src} title={preview?.title} onClose={() => setPreview(null)} />
    </div>
  );
}

export function PaymentSettingsPage() {
  const [settings, setSettings] = useState({});
  const [defaultQrFile, setDefaultQrFile] = useState(null);
  const [defaultQrPreview, setDefaultQrPreview] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [qrs, setQrs] = useState([]);
  const [qrForm, setQrForm] = useState({ platform: 'gpay', custom_platform_name: '', upi_id: '', upi_name: '', file: null });
  const [qrPreview, setQrPreview] = useState('');
  const [qrDragActive, setQrDragActive] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [uploadingDefaultQuick, setUploadingDefaultQuick] = useState(false);
  const [msg, setMsg] = useState(null);
  const qrInputRef = useRef(null);
  const defaultQrRef = useRef(null);
  const defaultQuickRef = useRef(null);

  const PLATFORM_OPTIONS = [
    { key: 'gpay', label: 'GPay', icon: 'fa-brands fa-google-pay', color: '#2563eb' },
    { key: 'phonepe', label: 'PhonePe', icon: 'fa-solid fa-mobile-screen-button', color: '#6739b7' },
    { key: 'paytm', label: 'Paytm', icon: 'fa-solid fa-wallet', color: '#00baf2' },
    { key: 'bhim', label: 'BHIM', icon: 'fa-solid fa-building-columns', color: '#16a34a' },
    { key: 'navi', label: 'Navi', icon: 'fa-solid fa-qrcode', color: '#0d9488' },
    { key: 'other', label: 'Other UPI', icon: 'fa-solid fa-plus', color: '#475569' },
  ];

  const isValidImageFile = (f) =>
    Boolean(f && (f.type?.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(f.name || '')));

  const handleSelectQrFile = (f) => {
    if (!f) {
      setQrForm((p) => ({ ...p, file: null }));
      setQrPreview('');
      return;
    }
    if (!isValidImageFile(f)) {
      swalToast('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      swalToast('QR image must be smaller than 10 MB.', 'error');
      return;
    }
    setQrForm((p) => ({ ...p, file: f }));
    setQrPreview(URL.createObjectURL(f));
  };

  const uploadDefaultQrQuick = async (f) => {
    if (!f) return;
    if (!isValidImageFile(f)) {
      swalToast('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      swalToast('QR image must be smaller than 10 MB.', 'error');
      return;
    }
    setDefaultQrFile(f);
    setDefaultQrPreview(URL.createObjectURL(f));
    setUploadingDefaultQuick(true);
    try {
      const fd = new FormData();
      fd.append('qr_code', f);
      const { ok, status, data } = await adminFetch('/api/admin/payments/settings', { method: 'POST', body: fd });
      const message = data?.message || (ok ? 'Default QR uploaded!' : `Upload failed (HTTP ${status || 'Network'})`);
      setMsg({ type: ok && data?.success ? 'success' : 'error', text: message });
      if (ok && data?.success) {
        if (data.qr_code_url) {
          setSettings((prev) => ({ ...prev, qr_code_url: data.qr_code_url }));
        }
        await load();
        setDefaultQrFile(null);
        setDefaultQrPreview('');
        if (defaultQrRef.current) defaultQrRef.current.value = '';
        if (defaultQuickRef.current) defaultQuickRef.current.value = '';
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Error uploading default QR.' });
    } finally {
      setUploadingDefaultQuick(false);
    }
  };

  const load = useCallback(async () => {
    const { ok, data } = await adminFetch('/api/admin/payments/settings');
    if (ok && data.success) {
      setSettings(data.settings || {});
      setQrs(data.qrs || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addQr = async (e) => {
    e.preventDefault();
    if (!qrForm.platform) {
      setMsg({ type: 'error', text: 'Please select a Payment Platform first.' });
      return;
    }
    if (!qrForm.file) {
      setMsg({ type: 'error', text: 'Please select a QR Image file to upload.' });
      return;
    }
    setUploadingQr(true);
    try {
      const fd = new FormData();
      fd.append('platform', qrForm.platform);
      if (qrForm.platform === 'other') fd.append('custom_platform_name', qrForm.custom_platform_name);
      fd.append('upi_id', qrForm.upi_id);
      fd.append('upi_name', qrForm.upi_name);
      fd.append('qr_code', qrForm.file);

      const { ok, status, data } = await adminFetch('/api/admin/payments/qrs', { method: 'POST', body: fd });
      const message = data?.message || (ok ? 'Payment QR uploaded!' : `Upload failed (HTTP ${status || 'Network'})`);
      setMsg({ type: ok && data?.success ? 'success' : 'error', text: message });
      if (ok && data?.success) {
        if (data.qr) {
          setQrs((prev) => [...prev.filter((x) => x.id !== data.qr.id), data.qr]);
        }
        setQrForm((prev) => ({ ...prev, custom_platform_name: '', upi_id: '', upi_name: '', file: null }));
        setQrPreview('');
        if (qrInputRef.current) qrInputRef.current.value = '';
        await load();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Error uploading QR image.' });
    } finally {
      setUploadingQr(false);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const fd = new FormData();
      Object.entries(settings).forEach(([k, v]) => {
        if (k === 'qr_code_url' || v === undefined || v === null) return;
        fd.append(k, String(v));
      });
      if (defaultQrFile) fd.append('qr_code', defaultQrFile);

      const { ok, status, data } = await adminFetch('/api/admin/payments/settings', { method: 'POST', body: fd });
      const message = data?.message || (ok ? 'Settings saved!' : `Save failed (HTTP ${status || 'Network'})`);
      setMsg({ type: ok && data?.success ? 'success' : 'error', text: message });
      if (ok && data?.success) {
        if (data.qr_code_url) {
          setSettings((prev) => ({ ...prev, qr_code_url: data.qr_code_url }));
        }
        await load();
        setDefaultQrFile(null);
        setDefaultQrPreview('');
        if (defaultQrRef.current) defaultQrRef.current.value = '';
      }
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Error saving settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const fallbackPlatformQr = qrs.find((q) => q.is_active) || qrs[0] || null;
  const previewDefaultQrUrl = defaultQrPreview || uploadUrl(settings.qr_code_url) || uploadUrl(fallbackPlatformQr?.qr_code_url);
  const previewLabel = defaultQrPreview
    ? 'Unsaved Preview (Click Save below)'
    : settings.qr_code_url
    ? 'Default Fallback QR (Saved)'
    : fallbackPlatformQr
    ? `Active Platform QR (${fallbackPlatformQr.platform_name})`
    : '';

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      <div className="row g-4">
        {/* Multi-Platform UPI QR Management Section */}
        <div className="col-12">
          <div className="card-custom shadow-sm mb-2">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-qrcode text-primary"></i>
                <span>Multi-Platform Deposit QR Codes (GPay, PhonePe, Paytm, BHIM, Navi &amp; Other)</span>
              </h6>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-1 rounded-pill">
                {qrs.length} Configured
              </span>
            </div>

            <div className="card-custom-body p-4">
              <div className="row g-4">
                <div
                  className="col-lg-5 pe-lg-4"
                  onPaste={(e) => {
                    const imgItem = Array.from(e.clipboardData?.items || []).find((it) => it.type.startsWith('image/'));
                    if (imgItem) {
                      const f = imgItem.getAsFile();
                      if (f) handleSelectQrFile(f);
                    }
                  }}
                >
                  <div className="p-3 bg-light border">
                    <h6 className="fw-bold text-dark mb-3 d-flex align-items-center justify-content-between gap-2">
                      <span className="d-flex align-items-center gap-2">
                        <i className="fa-solid fa-cloud-arrow-up text-success"></i>
                        <span>Quick Upload Platform QR</span>
                      </span>
                      <span className="badge bg-success-subtle text-success border border-success-subtle small">
                        Drop / Paste / Browse
                      </span>
                    </h6>

                    <form onSubmit={addQr}>
                      <div className="mb-3">
                        <label className="form-label fw-bold small text-muted mb-2">
                          1. Tap Payment App <span className="text-danger">*</span>
                        </label>
                        <div className="row g-2">
                          {PLATFORM_OPTIONS.map((opt) => {
                            const active = qrForm.platform === opt.key;
                            return (
                              <div key={opt.key} className="col-4">
                                <button
                                  type="button"
                                  onClick={() => setQrForm({ ...qrForm, platform: opt.key })}
                                  className={`btn btn-sm w-100 fw-bold d-flex align-items-center justify-content-center gap-1 py-2 ${
                                    active ? 'text-white shadow-sm' : 'btn-outline-secondary bg-white text-dark'
                                  }`}
                                  style={active ? { backgroundColor: opt.color, borderColor: opt.color } : undefined}
                                >
                                  <i className={opt.icon}></i>
                                  <span className="small">{opt.label}</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {qrForm.platform === 'other' && (
                        <div className="mb-3">
                          <label className="form-label fw-bold small text-muted">
                            Specify Platform Name <span className="text-danger">*</span>
                          </label>
                          <div className="input-group">
                            <span className="input-group-text bg-white">
                              <i className="fa-solid fa-pen-nib text-primary"></i>
                            </span>
                            <input
                              type="text"
                              required
                              className="form-control"
                              placeholder="e.g. Amazon Pay, Cred, Super.money"
                              value={qrForm.custom_platform_name}
                              onChange={(e) => setQrForm({ ...qrForm, custom_platform_name: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      <div className="mb-3">
                        <label className="form-label fw-bold small text-muted">
                          2. Drop, Paste (Ctrl+V), or Click to Select QR Image <span className="text-danger">*</span>
                        </label>
                        <input
                          ref={qrInputRef}
                          type="file"
                          className="d-none"
                          accept="image/*"
                          onChange={(e) => handleSelectQrFile(e.target.files?.[0] || null)}
                        />
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => qrInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              qrInputRef.current?.click();
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setQrDragActive(true);
                          }}
                          onDragLeave={() => setQrDragActive(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setQrDragActive(false);
                            const f = e.dataTransfer?.files?.[0] || null;
                            if (f) handleSelectQrFile(f);
                          }}
                          className={`p-3 text-center bg-white border ${qrDragActive ? 'border-primary bg-primary-subtle' : 'border-secondary-subtle'}`}
                          style={{ borderStyle: 'dashed', borderWidth: '2px', cursor: 'pointer' }}
                        >
                          {qrPreview ? (
                            <div>
                              <img src={qrPreview} alt="Preview" className="img-fluid mb-2 border" style={{ maxHeight: '150px', objectFit: 'contain' }} />
                              <div className="d-flex justify-content-center gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    qrInputRef.current?.click();
                                  }}
                                  className="btn btn-sm btn-outline-primary fw-bold"
                                >
                                  <i className="fa-solid fa-arrows-rotate me-1"></i> Change Image
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectQrFile(null);
                                    if (qrInputRef.current) qrInputRef.current.value = '';
                                  }}
                                  className="btn btn-sm btn-outline-danger fw-bold"
                                >
                                  <i className="fa-solid fa-xmark me-1"></i> Remove
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="py-3">
                              <i className="fa-solid fa-qrcode fs-2 text-primary mb-2 d-block"></i>
                              <div className="fw-bold text-dark small">Click Here to Choose QR Image</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                or Drag &amp; Drop / Press Ctrl+V to Paste (PNG, JPG, WEBP &bull; Max 4MB)
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="row g-2 mb-3">
                        <div className="col-sm-6">
                          <label className="form-label fw-bold small text-muted mb-1">UPI ID (Optional)</label>
                          <input
                            type="text"
                            className="form-control form-control-sm font-monospace"
                            placeholder={settings.upi_id || 'merchant@ybl'}
                            value={qrForm.upi_id}
                            onChange={(e) => setQrForm({ ...qrForm, upi_id: e.target.value })}
                          />
                        </div>
                        <div className="col-sm-6">
                          <label className="form-label fw-bold small text-muted mb-1">Payee Name (Optional)</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={settings.upi_name || 'S16B Merchant'}
                            value={qrForm.upi_name}
                            onChange={(e) => setQrForm({ ...qrForm, upi_name: e.target.value })}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={uploadingQr}
                        className="btn btn-primary w-100 fw-bold py-2 shadow-sm"
                        style={{ background: '#0077b6', border: 'none' }}
                      >
                        <i className="fa-solid fa-cloud-arrow-up me-1"></i>
                        {uploadingQr ? 'Uploading...' : `Upload & Add ${PLATFORM_OPTIONS.find((x) => x.key === qrForm.platform)?.label || 'Platform'} QR`}
                      </button>
                    </form>
                  </div>
                </div>

                <div className="col-lg-7">
                  <h6 className="fw-bold text-dark mb-3 d-flex align-items-center justify-content-between">
                    <span>
                      <i className="fa-solid fa-list-check text-primary me-2"></i> Configured Platform QRs
                    </span>
                    <span className="small text-muted">Shown to players on the Deposit page</span>
                  </h6>

                  {qrs.length === 0 ? (
                    <div className="text-center py-5 bg-light rounded-4 border">
                      <i className="fa-solid fa-qrcode fs-1 text-muted opacity-50 mb-2"></i>
                      <h6 className="fw-bold text-dark">No Platform QRs Added Yet</h6>
                      <p className="small text-muted mb-0">
                        Upload GPay, PhonePe, Paytm, BHIM, Navi, or other QRs on the left so players can choose their platform.
                      </p>
                    </div>
                  ) : (
                    <div className="row g-3">
                      {qrs.map((qr) => (
                        <div key={qr.id} className="col-md-6">
                          <div className={`card h-100 border ${qr.is_active ? 'border-primary-subtle shadow-sm' : 'border-secondary-subtle opacity-75'} rounded-4 overflow-hidden`}>
                            <div className="card-header bg-white py-2 px-3 border-bottom d-flex align-items-center justify-content-between">
                              <span
                                className="badge px-2 py-1 rounded-pill fw-bold d-flex align-items-center gap-1"
                                style={{ backgroundColor: qr.badge_color || '#0284c7', color: '#fff' }}
                              >
                                <i className={qr.icon_class || 'fa-solid fa-qrcode'}></i>
                                <span>{qr.platform_name}</span>
                              </span>
                              <span className={`badge small rounded-pill ${qr.is_active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                                {qr.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                            <div className="card-body p-3 text-center">
                              <div className="p-2 bg-light rounded-0 d-inline-block border mb-2">
                                <img
                                  src={uploadUrl(qr.qr_code_url)}
                                  alt={qr.platform_name}
                                  className="img-fluid"
                                  style={{ maxHeight: '140px', width: 'auto', objectFit: 'contain' }}
                                />
                              </div>
                              <div className="small font-monospace fw-bold text-dark text-truncate">{qr.upi_id || settings.upi_id || 'Default UPI'}</div>
                              <div className="small text-muted text-truncate">{qr.upi_name || settings.upi_name || 'Default Payee'}</div>
                            </div>
                            <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-between gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  const r = await adminFetch(`/api/admin/payments/qrs/${qr.id}/toggle`, { method: 'POST' });
                                  setMsg({ type: r.ok ? 'success' : 'error', text: r.data?.message });
                                  load();
                                }}
                                className={`btn btn-sm rounded-pill flex-grow-1 fw-bold ${qr.is_active ? 'btn-outline-secondary' : 'btn-outline-success'}`}
                              >
                                <i className={`fa-solid ${qr.is_active ? 'fa-eye-slash' : 'fa-eye'} me-1`}></i>
                                {qr.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const confirmed = await swalConfirm({
                                    title: 'Delete Payment QR?',
                                    text: `Delete ${qr.platform_name} QR?`,
                                    confirmText: 'Yes, Delete',
                                    confirmVariant: 'danger',
                                  });
                                  if (!confirmed) return;
                                  const r = await adminFetch(`/api/admin/payments/qrs/${qr.id}`, { method: 'DELETE' });
                                  setMsg({ type: r.ok ? 'success' : 'error', text: r.data?.message });
                                  load();
                                }}
                                className="btn btn-sm btn-outline-danger rounded-pill px-3"
                              >
                                <i className="fa-solid fa-trash"></i>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Left Column: Main System & Game Settings */}
        <div className="col-lg-8">
          <div className="card-custom">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-sliders text-primary"></i>
                <span>Configure Site, UPI &amp; Global Engine Limits</span>
              </h6>
            </div>
            <div className="card-custom-body">
              <form onSubmit={saveSettings}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Portal / Site Name</label>
                    <input type="text" required className="form-control" value={settings.site_name ?? ''} onChange={(e) => setSettings({ ...settings, site_name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">
                      Official Merchant UPI ID <span className="text-danger">*</span>
                    </label>
                    <input type="text" required className="form-control font-monospace" value={settings.upi_id ?? ''} onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Payee / Merchant Business Name</label>
                    <input type="text" className="form-control" value={settings.upi_name ?? ''} onChange={(e) => setSettings({ ...settings, upi_name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Winning Multiplier (Slot Payout Rate)</label>
                    <div className="input-group">
                      <input type="number" step="0.5" min="1" required className="form-control fw-bold" value={settings.win_multiplier ?? 90} onChange={(e) => setSettings({ ...settings, win_multiplier: e.target.value })} />
                      <span className="input-group-text bg-light">x (e.g. 90x)</span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">
                      <i className="fa-solid fa-percent text-success me-1"></i> Admin Win Commission Deduction
                    </label>
                    <div className="input-group">
                      <input type="number" step="0.5" min="0" max="100" required className="form-control fw-bold text-success font-monospace" value={settings.win_commission_percent ?? 10} onChange={(e) => setSettings({ ...settings, win_commission_percent: e.target.value })} />
                      <span className="input-group-text bg-success bg-opacity-10 text-success fw-bold">% Deduction</span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">
                      <i className="fa-solid fa-users text-warning me-1"></i> First Deposit Referral Bonus
                    </label>
                    <div className="input-group">
                      <input type="number" step="0.1" min="0" max="100" required className="form-control fw-bold font-monospace" value={settings.referral_commission_percent ?? 1} onChange={(e) => setSettings({ ...settings, referral_commission_percent: e.target.value })} />
                      <span className="input-group-text bg-warning bg-opacity-10 fw-bold">% Bonus</span>
                    </div>
                  </div>

                  {/* GLOBAL HOUSE PROFIT CONTROLLING BOX */}
                  <div className="col-12 my-2">
                    <div className="card border border-primary bg-primary bg-opacity-10 rounded-3 p-3">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px' }}>
                            <i className="fa-solid fa-shield-halved fs-5"></i>
                          </div>
                          <div>
                            <h6 className="mb-0 fw-bold text-primary">Global House Profit &amp; Minimum Payout Controlling</h6>
                            <small className="text-muted">Master control applied globally across all 11 games</small>
                          </div>
                        </div>
                        <div className="form-check form-switch fs-5">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="autoResultMode"
                            checked={Boolean(settings.auto_result_mode)}
                            onChange={(e) => setSettings({ ...settings, auto_result_mode: e.target.checked })}
                          />
                          <label className="form-check-label fs-6 fw-bold text-dark" htmlFor="autoResultMode">
                            Active Protection
                          </label>
                        </div>
                      </div>

                      <div className="row g-3 align-items-center mt-1">
                        <div className="col-md-5">
                          <label className="form-label fw-bold small text-dark mb-1">House Profit Target Rate (%)</label>
                          <div className="input-group">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max="100"
                              required
                              className="form-control fw-bold text-primary font-monospace fs-5"
                              value={settings.house_profit_rate ?? 78}
                              onChange={(e) => setSettings({ ...settings, house_profit_rate: e.target.value })}
                            />
                            <span className="input-group-text bg-primary text-white fw-bold">% Rate</span>
                          </div>
                          <div className="d-flex gap-1 mt-1 flex-wrap">
                            {[75, 80, 90, 95, 100].map((rate) => (
                              <button
                                key={rate}
                                type="button"
                                onClick={() => setSettings({ ...settings, house_profit_rate: rate })}
                                className={`btn btn-sm py-0 px-2 small ${rate === 100 ? 'btn-outline-primary fw-bold' : 'btn-outline-secondary'}`}
                              >
                                {rate}%{rate === 100 ? ' (Strict)' : ''}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="col-md-7">
                          <div className="row g-2">
                            <div className="col-sm-6">
                              <div className="bg-white rounded p-2 border shadow-sm h-100">
                                <span className="badge bg-danger mb-1">
                                  <i className="fa-solid fa-user me-1"></i> Single Bettor (Solo)
                                </span>
                                <div className="small fw-bold text-dark">User Will Always Lose</div>
                                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                  Single player bet picks lowest liability / unbetted outcome.
                                </div>
                              </div>
                            </div>
                            <div className="col-sm-6">
                              <div className="bg-white rounded p-2 border shadow-sm h-100">
                                <span className="badge bg-success mb-1">
                                  <i className="fa-solid fa-users me-1"></i> Multiple Bettors
                                </span>
                                <div className="small fw-bold text-dark">Minimum Rupees Bettor Wins</div>
                                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                  House selects outcome with lowest total payout obligation.
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label fw-bold small text-muted">Minimum Deposit (₹)</label>
                    <input type="number" min="1" required className="form-control font-monospace" value={settings.min_deposit ?? 100} onChange={(e) => setSettings({ ...settings, min_deposit: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-bold small text-muted">Maximum Deposit (₹)</label>
                    <input type="number" min="1" required className="form-control font-monospace" value={settings.max_deposit ?? 50000} onChange={(e) => setSettings({ ...settings, max_deposit: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-bold small text-muted">Minimum Withdrawal (₹)</label>
                    <input type="number" min="1" required className="form-control font-monospace" value={settings.min_withdrawal ?? 200} onChange={(e) => setSettings({ ...settings, min_withdrawal: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label fw-bold small text-muted">Betting Cutoff (Lock Mins)</label>
                    <div className="input-group">
                      <input type="number" min="1" max="10" required className="form-control font-monospace" value={settings.betting_lock_minutes ?? 2} onChange={(e) => setSettings({ ...settings, betting_lock_minutes: e.target.value })} />
                      <span className="input-group-text bg-light">Mins</span>
                    </div>
                  </div>

                  {/* Direct Bank Account Details */}
                  <div className="col-12 mt-3 pt-3 border-top">
                    <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-1">
                      <i className="fa-solid fa-building-columns text-primary"></i>
                      <span>Official Bank Account Transfer Details (Optional)</span>
                    </h6>
                    <p className="small text-muted mb-2">Shown on Deposit page for direct IMPS/NEFT transfers.</p>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Business / Account Holder Name</label>
                    <input type="text" className="form-control" value={settings.business_name ?? ''} onChange={(e) => setSettings({ ...settings, business_name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Bank Name</label>
                    <input type="text" className="form-control" value={settings.bank_name ?? ''} onChange={(e) => setSettings({ ...settings, bank_name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Bank Account Number</label>
                    <input type="text" className="form-control font-monospace" value={settings.bank_account_number ?? ''} onChange={(e) => setSettings({ ...settings, bank_account_number: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold small text-muted">Bank IFSC Code</label>
                    <input type="text" className="form-control font-monospace text-uppercase" value={settings.bank_ifsc ?? ''} onChange={(e) => setSettings({ ...settings, bank_ifsc: e.target.value.toUpperCase() })} />
                  </div>

                  {/* Lottery & WinGo Bet Limits */}
                  <div className="col-12 mt-3 pt-3 border-top">
                    <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-2">
                      <i className="fa-solid fa-gamepad text-primary"></i>
                      <span>Betting Amount Controlling (Lottery &amp; WinGo)</span>
                    </h6>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 rounded-3 border bg-light h-100">
                      <div className="fw-bold text-primary small text-uppercase mb-2">
                        <i className="fa-solid fa-ticket me-1"></i> 2-Digit Slot Game Limits
                      </div>
                      <div className="row g-2">
                        <div className="col-6">
                          <label className="form-label fw-bold small text-muted">Min Bet (₹)</label>
                          <input type="number" className="form-control fw-bold font-monospace" value={settings.lottery_min_bet ?? 10} onChange={(e) => setSettings({ ...settings, lottery_min_bet: e.target.value })} />
                        </div>
                        <div className="col-6">
                          <label className="form-label fw-bold small text-muted">Max Bet (₹)</label>
                          <input type="number" className="form-control fw-bold font-monospace" value={settings.lottery_max_bet ?? 10000} onChange={(e) => setSettings({ ...settings, lottery_max_bet: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="p-3 rounded-3 border bg-light h-100">
                      <div className="fw-bold text-danger small text-uppercase mb-2">
                        <i className="fa-solid fa-palette me-1"></i> WinGo Color Game Limits
                      </div>
                      <div className="row g-2">
                        <div className="col-6">
                          <label className="form-label fw-bold small text-muted">Min Bet (₹)</label>
                          <input type="number" className="form-control fw-bold font-monospace" value={settings.wingo_min_bet ?? 1} onChange={(e) => setSettings({ ...settings, wingo_min_bet: e.target.value })} />
                        </div>
                        <div className="col-6">
                          <label className="form-label fw-bold small text-muted">Max Bet (₹)</label>
                          <input type="number" className="form-control fw-bold font-monospace" value={settings.wingo_max_bet ?? 50000} onChange={(e) => setSettings({ ...settings, wingo_max_bet: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Support Link Banner */}
                  <div className="col-12 mt-3">
                    <div className="p-3 rounded-4 border d-flex flex-wrap align-items-center justify-content-between gap-3 shadow-sm" style={{ background: 'rgba(34, 197, 94, 0.08)', borderColor: 'rgba(34, 197, 94, 0.3)' }}>
                      <div className="d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '44px', height: '44px', fontSize: '1.2rem' }}>
                          <i className="fa-solid fa-headset"></i>
                        </div>
                        <div>
                          <h6 className="fw-bold text-dark mb-1">Website Floating Support Settings</h6>
                          <div className="small text-muted">
                            Support Email: <strong className="text-primary">{settings.support_email || 'support@s16b.com'}</strong>
                          </div>
                        </div>
                      </div>
                      <Link to="/support" className="btn btn-success rounded-pill fw-bold px-4 py-2 btn-sm shadow-sm">
                        <i className="fa-solid fa-headset me-1"></i> Manage Support Contacts &rarr;
                      </Link>
                    </div>
                  </div>

                  {/* Upload Default UPI QR Code Image */}
                  <div className="col-12 mt-3 pt-3 border-top">
                    <label className="form-label fw-bold text-dark">
                      <i className="fa-solid fa-cloud-arrow-up text-primary me-1"></i> Upload Default UPI QR Code Image
                    </label>
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                      <input
                        ref={defaultQrRef}
                        type="file"
                        accept="image/*"
                        className="form-control flex-grow-1"
                        style={{ minWidth: '220px' }}
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          setDefaultQrFile(f);
                          setDefaultQrPreview(f ? URL.createObjectURL(f) : '');
                        }}
                      />
                      {defaultQrFile && (
                        <button
                          type="button"
                          disabled={uploadingDefaultQuick}
                          onClick={() => uploadDefaultQrQuick(defaultQrFile)}
                          className="btn btn-success fw-bold px-3"
                        >
                          <i className="fa-solid fa-cloud-arrow-up me-1"></i>
                          {uploadingDefaultQuick ? 'Uploading...' : 'Upload QR Now'}
                        </button>
                      )}
                    </div>
                    <div className="form-text small">Upload your fallback PhonePe, GPay, or Paytm merchant QR image (PNG, JPG, WEBP - Max 10MB).</div>
                  </div>

                  <div className="col-12">
                    <label className="form-label fw-bold small text-muted">Deposit Instructions for Players</label>
                    <textarea rows={3} className="form-control" value={settings.instructions ?? ''} onChange={(e) => setSettings({ ...settings, instructions: e.target.value })} />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-top d-flex justify-content-end">
                  <button type="submit" disabled={savingSettings} className="btn btn-primary px-4 py-2 rounded-pill fw-bold shadow-sm" style={{ background: '#0077b6', border: 'none' }}>
                    <i className="fa-solid fa-floppy-disk me-2"></i>
                    {savingSettings ? 'Saving...' : 'Save & Update Settings'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Live Player Deposit QR Preview + 1-Click Default QR Upload */}
        <div className="col-lg-4">
          <div className="card-custom text-center mb-4">
            <div className="card-custom-header justify-content-center">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-eye text-info"></i>
                <span>Player Deposit QR Preview</span>
              </h6>
            </div>
            <div className="card-custom-body">
              <input
                ref={defaultQuickRef}
                type="file"
                accept="image/*"
                className="d-none"
                onChange={(e) => uploadDefaultQrQuick(e.target.files?.[0] || null)}
              />
              <div
                role="button"
                tabIndex={0}
                onClick={() => defaultQuickRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer?.files?.[0] || null;
                  if (f) uploadDefaultQrQuick(f);
                }}
                title="Click or Drag & Drop to Upload Default Fallback QR immediately"
                className="p-3 bg-light border d-inline-block shadow-sm mb-3"
                style={{ cursor: 'pointer', borderStyle: 'dashed', borderWidth: '2px' }}
              >
                {previewDefaultQrUrl ? (
                  <img src={previewDefaultQrUrl} alt="QR Preview" className="img-fluid" style={{ maxHeight: '220px', objectFit: 'contain' }} />
                ) : (
                  <div className="p-4 text-muted small">
                    <i className="fa-solid fa-cloud-arrow-up fs-3 d-block mb-2 text-primary"></i>
                    Click or Drop Image to Upload Default QR
                  </div>
                )}
              </div>
              <div className="mb-3">
                <button
                  type="button"
                  disabled={uploadingDefaultQuick}
                  onClick={() => defaultQuickRef.current?.click()}
                  className="btn btn-sm btn-primary fw-bold px-3 w-100"
                >
                  <i className="fa-solid fa-cloud-arrow-up me-1"></i>
                  {uploadingDefaultQuick ? 'Uploading Default QR...' : settings.qr_code_url ? 'Change Default QR (1-Click Upload)' : 'Upload Default QR (1-Click)'}
                </button>
              </div>
              {previewLabel && (
                <div className="mb-2">
                  <span className="badge bg-info-subtle text-info border border-info-subtle small">{previewLabel}</span>
                </div>
              )}
              <div className="fw-bold text-dark font-monospace mb-1">
                {settings.qr_code_url ? settings.upi_id || 'Not set' : fallbackPlatformQr?.upi_id || settings.upi_id || 'Not set'}
              </div>
              <div className="text-muted small mb-2">
                {settings.qr_code_url ? settings.upi_name || 'Official Merchant' : fallbackPlatformQr?.upi_name || settings.upi_name || 'Official Merchant'}
              </div>
              <div className="alert alert-light border small text-muted text-start mb-0">
                <i className="fa-solid fa-circle-check text-success me-1"></i> Players see this fallback QR code when no platform-specific QR is chosen.
              </div>
            </div>
          </div>

          <div className="card-custom">
            <div className="card-custom-body text-center p-4">
              <div className="rounded-circle bg-success bg-opacity-10 text-success d-inline-flex align-items-center justify-content-center mb-3" style={{ width: '56px', height: '56px', fontSize: '1.5rem' }}>
                <i className="fa-solid fa-headset"></i>
              </div>
              <h6 className="fw-bold text-dark mb-1">Email Support Settings</h6>
              <p className="small text-muted mb-3">Manage floating support email on the dedicated settings page.</p>
              <Link to="/support" className="btn btn-outline-success rounded-pill fw-bold px-4 py-2 w-100">
                <i className="fa-solid fa-gear me-1"></i> Open Support Settings
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SupportPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch('/api/admin/support').then(({ ok, data }) => {
      if (ok && data.success) {
        setEmail(data.support_email || '');
      }
    });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { ok, data } = await adminFetch('/api/admin/support', {
        method: 'POST',
        body: JSON.stringify({ support_email: email }),
      });
      setMsg({ type: ok && data.success ? 'success' : 'error', text: data.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card-custom">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-headset text-primary"></i>
                <span>Configure Floating Support Contact</span>
              </h6>
              <span className="badge bg-success-subtle text-success px-3 py-1">
                <i className="fa-solid fa-bolt me-1"></i> Live Real-Time Sync
              </span>
            </div>
            <div className="card-custom-body p-4">
              <div className="alert border-0 p-3 small mb-4" style={{ background: 'rgba(14,165,233,0.08)', color: '#0284c7' }}>
                <i className="fa-solid fa-circle-info me-1"></i> Changes saved here immediately update the floating Support Email button across all player screens.
              </div>

              <form onSubmit={save}>
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label fw-bold small text-dark mb-0">
                      <i className="fa-solid fa-envelope text-primary me-1"></i> Support Email{' '}
                      <span className="badge bg-primary-subtle text-primary">mailto: Link</span>
                    </label>
                    <a href={`mailto:${email}`} className="btn btn-sm btn-outline-primary py-0 px-2">
                      Test Email &rarr;
                    </a>
                  </div>
                  <div className="input-group input-group-lg shadow-sm">
                    <span className="input-group-text bg-primary text-white">
                      <i className="fa-solid fa-envelope"></i>
                    </span>
                    <input type="email" required className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>

                <div className="pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <small className="text-muted">
                    <i className="fa-solid fa-shield-halved text-success me-1"></i> Validated &amp; published instantly
                  </small>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn text-white px-4 py-2 fw-bold shadow-sm"
                    style={{ background: 'linear-gradient(135deg, #0284c7, #0369a1)', border: 'none' }}
                  >
                    <i className="fa-solid fa-floppy-disk me-1"></i>
                    {saving ? 'Saving...' : 'Save Support Settings'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Live Floating Button Preview */}
        <div className="col-lg-5">
          <div className="card-custom">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-mobile-screen text-primary"></i>
                <span>Live Floating Button Preview</span>
              </h6>
              <span className="badge bg-light text-dark border">Player View</span>
            </div>
            <div className="card-custom-body p-4">
              <div
                className="p-3 position-relative text-white d-flex flex-column justify-content-between"
                style={{ background: 'linear-gradient(180deg, #0b1329 0%, #172554 100%)', minHeight: '220px' }}
              >
                <div className="d-flex justify-content-between align-items-center small">
                  <span className="fw-bold">
                    <i className="fa-solid fa-signal text-info me-1"></i> S16B LIVE
                  </span>
                  <span className="badge bg-white bg-opacity-10">Screen Corner</span>
                </div>

                <div className="text-center text-white-50 small my-4">Player Game / Lobby Area</div>

                <div className="d-flex flex-column align-items-end gap-2">
                  <div className="d-inline-flex align-items-center gap-2 bg-dark bg-opacity-75 px-3 py-1 border border-info border-opacity-25 small">
                    <span>{email || 'support@s16b.com'}</span>
                    <span className="bg-primary text-white d-inline-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                      <i className="fa-solid fa-envelope"></i>
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-light p-3 mt-3 d-flex justify-content-between align-items-center small">
                <span className="text-muted fw-semibold">Check Live on Website:</span>
                <a href={PLAYER_URL} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary fw-bold px-3">
                  Open Lobby <i className="fa-solid fa-arrow-up-right-from-square ms-1"></i>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
