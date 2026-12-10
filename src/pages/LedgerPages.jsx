import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BootstrapPagination, BsModal, FlashAlert, fmtIst, fmtMoney, ImageLightboxModal, uploadUrl } from '../components/AdminUI';
import { API_BASE, adminFetch, getAdminToken } from '../utils/api';
import { swalConfirm } from '../utils/swal';

function BalanceRadioModal({ player, postUrlPrefix, onClose, onSuccess }) {
  const [action, setAction] = useState('credit');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!player) return;
    setSaving(true);
    try {
      const { ok, data } = await adminFetch(`${postUrlPrefix}/${player.id}/balance`, {
        method: 'POST',
        body: JSON.stringify({ action, amount: Number(amount), notes }),
      });
      onSuccess({ type: ok && data.success ? 'success' : 'error', text: data.message });
      if (ok && data.success) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <BsModal
      open={Boolean(player)}
      title={`Adjust Balance: ${player?.name || ''}`}
      iconClass="fa-solid fa-wallet text-primary"
      onClose={onClose}
    >
      {player && (
        <form onSubmit={submit}>
          <div className="alert alert-light border small d-flex justify-content-between mb-3">
            <span>
              Phone: <strong>{player.phone}</strong>
            </span>
            <span>
              Wallet: <strong className="text-success font-monospace">₹{fmtMoney(player.balance)}</strong>
            </span>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-6">
              <input
                type="radio"
                className="btn-check"
                name="balAction"
                id="balCredit"
                checked={action === 'credit'}
                onChange={() => setAction('credit')}
              />
              <label className="btn btn-outline-success w-100 fw-bold rounded-3 py-2" htmlFor="balCredit">
                <i className="fa-solid fa-plus-circle me-1"></i> Credit (+)
              </label>
            </div>
            <div className="col-6">
              <input
                type="radio"
                className="btn-check"
                name="balAction"
                id="balDebit"
                checked={action === 'debit'}
                onChange={() => setAction('debit')}
              />
              <label className="btn btn-outline-danger w-100 fw-bold rounded-3 py-2" htmlFor="balDebit">
                <i className="fa-solid fa-minus-circle me-1"></i> Debit (-)
              </label>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">Amount (₹) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className="form-control font-monospace fw-bold"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="mb-3">
            <label className="form-label fw-bold small text-muted">Narration / Notes</label>
            <input
              type="text"
              className="form-control"
              placeholder="Bonus, settlement, manual fix..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" onClick={onClose} className="btn btn-light rounded-pill px-3">
              Cancel
            </button>
            <button type="submit" disabled={saving} className={`btn rounded-pill px-4 fw-bold ${action === 'credit' ? 'btn-success' : 'btn-danger'}`}>
              {saving ? 'Applying...' : 'Confirm Adjustment'}
            </button>
          </div>
        </form>
      )}
    </BsModal>
  );
}

export function LedgerIndexPage() {
  const [data, setData] = useState({ global_stats: {}, players: [], pagination: { page: 1, per_page: 20, total: 0, last_page: 1 } });
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [sort, setSort] = useState('id_desc');
  const [page, setPage] = useState(1);
  const [modalPlayer, setModalPlayer] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch(
      `/api/admin/ledger?search=${encodeURIComponent(querySearch)}&sort=${sort}&page=${page}`
    );
    if (ok && res.success) setData(res);
  }, [querySearch, sort, page]);

  useEffect(() => {
    load();
  }, [load]);

  const g = data.global_stats || {};
  const kpiCards = [
    { label: 'Total Players', val: g.total_players || 0, sub: `${g.active_players || 0} Active`, icon: 'fa-solid fa-users', color: '#0284c7' },
    { label: 'Wallet Exposure', val: `₹${fmtMoney(g.total_player_balance)}`, sub: 'Live balances', icon: 'fa-solid fa-wallet', color: '#0ea5e9' },
    { label: 'Total Deposits', val: `₹${fmtMoney(g.total_deposits)}`, sub: `${g.approved_deposits_count || 0} Approved`, icon: 'fa-solid fa-circle-arrow-down', color: '#10b981' },
    { label: 'Total Withdrawals', val: `₹${fmtMoney(g.total_withdrawals)}`, sub: `${g.settled_withdrawals_count || 0} Settled`, icon: 'fa-solid fa-arrow-up-from-bracket', color: '#f59e0b' },
    {
      label: 'Adjusted Balance',
      val: `₹${fmtMoney(g.net_adjusted)}`,
      sub: `+₹${fmtMoney(g.total_adjusted_credits, 0)} Cr | -₹${fmtMoney(g.total_adjusted_debits, 0)} Dr`,
      icon: 'fa-solid fa-sliders',
      color: '#7c3aed',
    },
    { label: 'Total Bets Wagered', val: `₹${fmtMoney(g.total_bets)}`, sub: `${g.total_bets_count || 0} Total Bets`, icon: 'fa-solid fa-coins', color: '#64748b' },
    {
      label: 'Platform GGR',
      val: `₹${fmtMoney(g.net_ggr)}`,
      sub: Number(g.net_ggr) >= 0 ? 'House Profit' : 'Player Surplus',
      icon: 'fa-solid fa-chart-line',
      color: Number(g.net_ggr) >= 0 ? '#10b981' : '#ef4444',
    },
  ];

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* 7 KPI Cards (.row-cols-xxl-7) */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-4 row-cols-xxl-7 g-3 mb-4">
        {kpiCards.map((c) => (
          <div key={c.label} className="col">
            <div className="card border-0 shadow-sm rounded-4 p-3 h-100 bg-white" style={{ borderLeft: `4px solid ${c.color}` }}>
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div className="min-w-0">
                  <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.67rem' }}>{c.label}</div>
                  <div className="fs-6 fw-bold text-dark font-monospace mt-1 text-truncate">{c.val}</div>
                  <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>{c.sub}</div>
                </div>
                <i className={`${c.icon} opacity-75`} style={{ color: c.color }}></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Master Ledger Card */}
      <div className="card-custom">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-file-invoice-dollar text-success"></i>
            <span>Players Account Ledger</span>
            <span className="badge bg-primary-subtle text-primary rounded-pill small">
              {data.pagination?.total || 0} Total Players
            </span>
          </h6>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="d-flex flex-wrap gap-2"
          >
            <div className="input-group input-group-sm" style={{ width: '240px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search ID, name, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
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
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-magnifying-glass"></i>
              </button>
            </div>
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="id_desc">Newest First</option>
              <option value="balance_desc">Balance: High-Low</option>
              <option value="balance_asc">Balance: Low-High</option>
              <option value="deposited_desc">Deposited: High-Low</option>
              <option value="withdrawn_desc">Withdrawn: High-Low</option>
              <option value="bet_desc">Turnover: High-Low</option>
              <option value="won_desc">Winnings: High-Low</option>
              <option value="name_asc">Name: A-Z</option>
            </select>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Player</th>
                <th>Mobile Phone</th>
                <th>Current Balance</th>
                <th>Total Deposited</th>
                <th>Total Withdrawn</th>
                <th>Adjusted (+ / -)</th>
                <th>Turnover (Bets)</th>
                <th>Total Won</th>
                <th>Player Net P/L</th>
                <th>Status</th>
                <th className="text-end">Ledger Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.players.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-5 text-muted">
                    No ledger accounts found matching criteria.
                  </td>
                </tr>
              ) : (
                data.players.map((p) => {
                  const initials = String(p.name || 'U')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: '34px', height: '34px', fontSize: '0.75rem' }}
                          >
                            {initials}
                          </div>
                          <div>
                            <Link to={`/ledger/${p.id}`} className="fw-bold text-dark text-decoration-none">
                              {p.name}
                            </Link>
                            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                              #{String(p.id).slice(-6)} {p.email ? `• ${p.email}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="font-monospace">{p.phone}</td>
                      <td className="font-monospace fw-bold text-success">₹{fmtMoney(p.balance)}</td>
                      <td className="font-monospace text-primary">₹{fmtMoney(p.total_deposited)}</td>
                      <td className="font-monospace text-warning">₹{fmtMoney(p.total_withdrawn)}</td>
                      <td>
                        <div className="font-monospace fw-bold" style={{ color: '#7c3aed' }}>
                          {Number(p.net_adjusted) >= 0 ? '+₹' : '-₹'}
                          {fmtMoney(Math.abs(p.net_adjusted || 0))}
                        </div>
                        <small className="text-muted" style={{ fontSize: '0.68rem' }}>
                          +{fmtMoney(p.total_adjusted_credits, 0)} | -{fmtMoney(p.total_adjusted_debits, 0)}
                        </small>
                      </td>
                      <td className="font-monospace">₹{fmtMoney(p.total_bet)}</td>
                      <td className="font-monospace text-success">₹{fmtMoney(p.total_won)}</td>
                      <td>
                        <span
                          className={`badge rounded-pill font-monospace ${
                            p.net_pnl > 0
                              ? 'bg-success-subtle text-success'
                              : p.net_pnl < 0
                                ? 'bg-danger-subtle text-danger'
                                : 'bg-secondary-subtle text-secondary'
                          }`}
                        >
                          {p.net_pnl > 0 ? '+₹' : p.net_pnl < 0 ? '-₹' : '₹'}
                          {fmtMoney(Math.abs(p.net_pnl))}
                        </span>
                      </td>
                      <td>
                        {p.status === 'active' ? (
                          <span className="badge bg-success-subtle text-success rounded-pill">Active</span>
                        ) : (
                          <span className="badge bg-danger-subtle text-danger rounded-pill">Banned</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        <div className="d-inline-flex gap-1">
                          <Link to={`/ledger/${p.id}`} className="btn btn-sm btn-outline-primary rounded-pill px-2">
                            <i className="fa-solid fa-receipt me-1"></i> Statement
                          </Link>
                          <button
                            type="button"
                            onClick={() => setModalPlayer(p)}
                            className="btn btn-sm btn-outline-purple rounded-pill px-2"
                            title="Adjust Balance"
                          >
                            <i className="fa-solid fa-wallet"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-top bg-light">
          <BootstrapPagination pagination={data.pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>

      <BalanceRadioModal
        player={modalPlayer}
        postUrlPrefix="/api/admin/ledger"
        onClose={() => setModalPlayer(null)}
        onSuccess={(m) => {
          setMsg(m);
          load();
        }}
      />
    </div>
  );
}

export function LedgerDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [type, setType] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);
  const [gamesExpanded, setGamesExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      type,
      page: String(page),
      ...(dateFrom && { date_from: dateFrom }),
      ...(dateTo && { date_to: dateTo }),
      ...(querySearch && { search: querySearch }),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/ledger/${id}?${params.toString()}`);
    if (ok && res.success) setData(res);
  }, [id, type, page, dateFrom, dateTo, querySearch]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async () => {
    if (!data?.player) return;
    const actText = data.player.status === 'active' ? 'Suspend/Ban' : 'Activate';
    const confirmed = await swalConfirm({
      title: `${actText} Player?`,
      text: `${actText} ${data.player.name}?`,
      confirmText: `Yes, ${actText}`,
      confirmVariant: data.player.status === 'active' ? 'danger' : 'success',
    });
    if (!confirmed) return;
    const { ok, data: res } = await adminFetch(`/api/admin/users/${id}/toggle-status`, { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Player Statement...
      </div>
    );
  }

  const p = data.player;
  const s = data.stats || {};
  const tc = data.type_counts || {};
  const initials = String(p.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const exportParams = new URLSearchParams({
    token: getAdminToken(),
    ...(type !== 'all' && { type }),
    ...(dateFrom && { date_from: dateFrom }),
    ...(dateTo && { date_to: dateTo }),
  });

  const metricCards = [
    { label: 'Wallet Balance', val: `₹${fmtMoney(p.balance)}`, sub: 'Available funds', icon: 'fa-solid fa-wallet', color: '#0ea5e9' },
    { label: 'Total Deposits', val: `₹${fmtMoney(s.deposit_approved)}`, sub: `${s.deposit_count || 0} Approved`, icon: 'fa-solid fa-circle-arrow-down', color: '#10b981' },
    {
      label: 'Total Withdrawals',
      val: `₹${fmtMoney(s.withdrawal_approved)}`,
      sub: s.withdrawal_pending_count > 0 ? `${s.withdrawal_pending_count} Pending` : `${s.withdrawal_count || 0} Settled`,
      icon: 'fa-solid fa-arrow-up-from-bracket',
      color: '#f59e0b',
    },
    {
      label: 'Adjusted Balance',
      val: `₹${fmtMoney(s.admin_net_adjusted)}`,
      sub: `+₹${fmtMoney(s.admin_credits, 0)} Cr | -₹${fmtMoney(s.admin_debits, 0)} Dr`,
      icon: 'fa-solid fa-sliders',
      color: '#7c3aed',
    },
    { label: 'Turnover (Wagered)', val: `₹${fmtMoney(s.total_bet)}`, sub: `${s.bet_count || 0} Bets Placed`, icon: 'fa-solid fa-coins', color: '#64748b' },
    { label: 'Total Won (Payouts)', val: `₹${fmtMoney(s.total_won)}`, sub: `${s.won_count || 0} Wins`, icon: 'fa-solid fa-trophy', color: '#059669' },
    { label: 'Player Net P/L', val: `${s.net_pl >= 0 ? '+₹' : '-₹'}${fmtMoney(Math.abs(s.net_pl || 0))}`, sub: 'Won minus Wagered', icon: 'fa-solid fa-scale-balanced', color: s.net_pl >= 0 ? '#10b981' : '#ef4444' },
  ];

  const tabs = [
    { key: 'all', label: 'All', icon: 'fa-solid fa-list', count: tc.all || 0 },
    { key: 'deposit', label: 'Deposits', icon: 'fa-solid fa-arrow-down', count: tc.deposit || 0 },
    { key: 'withdrawal', label: 'Withdrawals', icon: 'fa-solid fa-arrow-up', count: tc.withdrawal || 0 },
    { key: 'admin_adjustment', label: 'Manual Adjustments', icon: 'fa-solid fa-sliders', count: tc.admin_adjustment || 0 },
    { key: 'bet_placed', label: 'Bets Placed', icon: 'fa-solid fa-dice', count: tc.bet_placed || 0 },
    { key: 'bet_won', label: 'Bets Won', icon: 'fa-solid fa-trophy', count: tc.bet_won || 0 },
  ];

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Breadcrumb & Actions Row */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 no-print">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Link to="/ledger" className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold">
            <i className="fa-solid fa-arrow-left me-1"></i> Ledger Master
          </Link>
          <span className="fw-bold text-dark">{p.name}</span>
          <span className="badge bg-light text-secondary border font-monospace">User ID: #{String(p.id).slice(-6)}</span>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button type="button" onClick={() => setModalOpen(true)} className="btn btn-sm btn-purple rounded-pill px-3 fw-bold">
            <i className="fa-solid fa-sliders me-1"></i> Adjust Balance (+ / -)
          </button>
          <a
            href={`${API_BASE}/api/admin/ledger/${id}/export?${exportParams.toString()}`}
            className="btn btn-sm btn-success rounded-pill px-3 fw-bold"
          >
            <i className="fa-solid fa-file-csv me-1"></i> Export CSV
          </a>
          <button type="button" onClick={() => window.print()} className="btn btn-sm btn-dark rounded-pill px-3 fw-bold">
            <i className="fa-solid fa-print me-1"></i> Print Passbook
          </button>
        </div>
      </div>

      {/* Print-only header */}
      <div className="print-only mb-4 border-bottom pb-2">
        <h3 className="fw-bold mb-0">S16B GAMING HUB — OFFICIAL PLAYER STATEMENT</h3>
        <div className="small text-muted">
          Player: {p.name} ({p.phone}) &bull; Balance: ₹{fmtMoney(p.balance)}
        </div>
      </div>

      {/* Player Profile Banner */}
      <div className="card-custom p-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0 fs-4"
              style={{ width: '56px', height: '56px' }}
            >
              {initials}
            </div>
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h5 className="fw-bold mb-0">{p.name}</h5>
                <span className={`badge rounded-pill ${p.status === 'active' ? 'bg-success' : 'bg-danger'}`}>
                  {p.status === 'active' ? 'Active' : 'Banned'}
                </span>
              </div>
              <div className="d-flex flex-wrap gap-3 small text-muted mt-1">
                <span>
                  <i className="fa-solid fa-phone me-1"></i> {p.phone}
                </span>
                {p.email && (
                  <span>
                    <i className="fa-solid fa-envelope me-1"></i> {p.email}
                  </span>
                )}
                <span>
                  <i className="fa-solid fa-ticket me-1"></i> {p.referral_code || '-'}
                </span>
                <span>
                  <i className="fa-solid fa-calendar me-1"></i> Joined {fmtIst(p.created_at)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleStatus}
            className={`btn btn-sm rounded-pill px-3 fw-bold no-print ${
              p.status === 'active' ? 'btn-outline-danger' : 'btn-outline-success'
            }`}
          >
            <i className={`fa-solid ${p.status === 'active' ? 'fa-ban' : 'fa-check'} me-1`}></i>
            {p.status === 'active' ? 'Suspend Account' : 'Activate Account'}
          </button>
        </div>
      </div>

      {/* 7 Financial Metric Cards */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-xl-4 row-cols-xxl-7 g-3 mb-4">
        {metricCards.map((c) => (
          <div key={c.label} className="col">
            <div className="card border-0 shadow-sm rounded-4 p-3 h-100 bg-white" style={{ borderLeft: `4px solid ${c.color}` }}>
              <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.67rem' }}>{c.label}</div>
              <div className="fs-6 fw-bold font-monospace mt-1 text-dark">{c.val}</div>
              <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>{c.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Account Statement & Passbook */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-book-open text-primary"></i>
            <span>Official Account Statement &amp; Passbook</span>
          </h6>
          <div className="d-flex flex-wrap gap-1 no-print">
            {tabs.map((tb) => (
              <button
                key={tb.key}
                type="button"
                onClick={() => {
                  setType(tb.key);
                  setPage(1);
                }}
                className={`btn btn-sm rounded-pill px-2.5 fw-bold ${type === tb.key ? 'btn-primary' : 'btn-outline-secondary'}`}
              >
                <i className={`${tb.icon} me-1`}></i>
                {tb.label} <span className="badge bg-light text-dark ms-1">{tb.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 bg-light border-bottom no-print">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="row g-2 align-items-end"
          >
            <div className="col-sm-3">
              <label className="form-label small fw-bold text-muted mb-1">From Date</label>
              <input type="date" className="form-control form-control-sm" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
            </div>
            <div className="col-sm-3">
              <label className="form-label small fw-bold text-muted mb-1">To Date</label>
              <input type="date" className="form-control form-control-sm" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
            </div>
            <div className="col-sm-4">
              <label className="form-label small fw-bold text-muted mb-1">Search UTR / Narration / ID</label>
              <input type="text" className="form-control form-control-sm" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="col-sm-2 d-flex gap-1">
              <button type="submit" className="btn btn-sm btn-primary flex-grow-1 fw-bold">
                <i className="fa-solid fa-magnifying-glass"></i>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                  setSearch('');
                  setQuerySearch('');
                  setType('all');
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

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Date &amp; Time</th>
                <th>Txn ID / Ref</th>
                <th>Type &amp; Narration Details</th>
                <th>Debit (-)</th>
                <th>Credit (+)</th>
                <th>Running Balance</th>
                <th className="text-end">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-5 text-muted">
                    No ledger transactions match the filter.
                  </td>
                </tr>
              ) : (
                data.transactions.map((t) => {
                  const isDebit =
                    t.type === 'withdrawal' ||
                    t.type === 'bet_placed' ||
                    (t.type === 'admin_adjustment' && Number(t.balanceAfter) < Number(t.balanceBefore));
                  const proofUrl = t.screenshotPath ? uploadUrl(t.screenshotPath) : t.adminProofPath ? uploadUrl(t.adminProofPath) : t.userQrPath ? uploadUrl(t.userQrPath) : '';

                  return (
                    <tr key={t._id}>
                      <td className="text-muted text-nowrap font-monospace" style={{ fontSize: '0.75rem' }}>
                        {fmtIst(t.createdAt)}
                      </td>
                      <td>
                        <div className="font-monospace fw-bold">#TXN-{String(t._id).slice(-6)}</div>
                        {t.utrNumber && <span className="badge bg-light text-dark border font-monospace">{t.utrNumber}</span>}
                      </td>
                      <td>
                        <div className="d-flex flex-wrap align-items-center gap-1 mb-1">
                          <span className="badge bg-dark-subtle text-dark text-uppercase">{t.type}</span>
                          {t.paymentMethod && (
                            <span className="badge bg-primary-subtle text-primary">
                              <i className="fa-solid fa-qrcode me-1"></i> QR: {t.paymentMethod}
                            </span>
                          )}
                          {t.reviewedBy?.name && (
                            <span className="badge bg-info-subtle text-info">
                              <i className="fa-solid fa-user-shield me-1"></i> By: {t.reviewedBy.name}
                            </span>
                          )}
                        </div>
                        <div>{t.adminNotes || t.notes || '-'}</div>
                        {(t.accountHolderName || t.accountNumber || t.accountDetails) && (
                          <small className="text-muted d-block">
                            {[t.accountHolderName, t.accountNumber, t.ifscCode, t.accountDetails].filter(Boolean).join(' • ')}
                          </small>
                        )}
                        {proofUrl && (
                          <button
                            type="button"
                            onClick={() => setPreview({ src: proofUrl, title: `Attachment • #TXN-${String(t._id).slice(-6)}` })}
                            className="btn btn-link btn-sm p-0 text-decoration-none mt-1"
                          >
                            <i className="fa-solid fa-image me-1"></i> View Attachment
                          </button>
                        )}
                      </td>
                      <td className="font-monospace fw-bold text-danger">{isDebit ? `-₹${fmtMoney(t.amount)}` : '—'}</td>
                      <td className="font-monospace fw-bold text-success">{!isDebit ? `+₹${fmtMoney(t.amount)}` : '—'}</td>
                      <td>
                        <div className="font-monospace fw-bold text-dark">₹{fmtMoney(t.balanceAfter)}</div>
                        <small className="text-muted font-monospace">Was: ₹{fmtMoney(t.balanceBefore)}</small>
                      </td>
                      <td className="text-end">
                        <span
                          className={`badge rounded-pill text-uppercase ${
                            ['approved', 'completed'].includes(t.status)
                              ? 'bg-success-subtle text-success'
                              : t.status === 'rejected'
                                ? 'bg-danger-subtle text-danger'
                                : 'bg-warning-subtle text-warning'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-top bg-light no-print">
          <BootstrapPagination pagination={data.pagination} onPageChange={(pg) => setPage(pg)} />
        </div>
      </div>

      {/* Collapsible 11-Game Breakdown Accordion */}
      <div className="card-custom no-print">
        <div
          className="card-custom-header cursor-pointer"
          style={{ cursor: 'pointer' }}
          onClick={() => setGamesExpanded((v) => !v)}
        >
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-gamepad text-primary"></i>
            <span>Game Turnover &amp; Winnings Breakdown (11 Game Modules)</span>
          </h6>
          <i className={`fa-solid ${gamesExpanded ? 'fa-chevron-up' : 'fa-chevron-down'} text-muted`}></i>
        </div>
        {gamesExpanded && (
          <div className="card-custom-body">
            <div className="row g-3">
              {(data.game_stats || []).map((g) => (
                <div key={g.key} className="col-sm-6 col-lg-4 col-xl-3">
                  <div className="p-3 rounded-3 border bg-light h-100">
                    <div className="fw-bold text-dark small mb-2">
                      <i className={`${g.icon} text-primary me-1`}></i> {g.name}
                    </div>
                    <div className="d-flex justify-content-between small text-muted">
                      <span>Bets:</span>
                      <strong className="font-monospace text-dark">{g.bets}</strong>
                    </div>
                    <div className="d-flex justify-content-between small text-muted">
                      <span>Wagered:</span>
                      <strong className="font-monospace text-dark">₹{fmtMoney(g.wagered)}</strong>
                    </div>
                    <div className="d-flex justify-content-between small text-muted">
                      <span>Won:</span>
                      <strong className="font-monospace text-success">₹{fmtMoney(g.won)}</strong>
                    </div>
                    <div className="d-flex justify-content-between small border-top pt-1 mt-1">
                      <span className="fw-bold">Player P/L:</span>
                      <strong className={`font-monospace ${g.net_pnl >= 0 ? 'text-success' : 'text-danger'}`}>
                        {g.net_pnl >= 0 ? '+₹' : '-₹'}
                        {fmtMoney(Math.abs(g.net_pnl))}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <BalanceRadioModal
        player={modalOpen ? p : null}
        postUrlPrefix="/api/admin/ledger"
        onClose={() => setModalOpen(false)}
        onSuccess={(m) => {
          setMsg(m);
          load();
        }}
      />

      <ImageLightboxModal src={preview?.src} title={preview?.title} onClose={() => setPreview(null)} />
    </div>
  );
}
