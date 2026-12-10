import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlashAlert, fmtIst, fmtMoney, GameStatusToggle } from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm } from '../utils/swal';

export default function DashboardPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/dashboard');
    if (ok && res.success) {
      setData(res);
      if (onStatusesChange && res.game_statuses) onStatusesChange(res.game_statuses);
    }
  }, [onStatusesChange]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const quickApproveDeposit = async (id, amount) => {
    const confirmed = await swalConfirm({
      title: 'Approve Deposit?',
      text: `Approve deposit of ₹${Number(amount).toFixed(2)} and credit user wallet?`,
      confirmText: 'Yes, Approve',
      icon: 'question',
      confirmVariant: 'success',
    });
    if (!confirmed) return;
    setBusyId(id);
    try {
      const { ok, data: res } = await adminFetch(`/api/admin/payments/deposits/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Quick approved from Dashboard' }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      loadDashboard();
    } finally {
      setBusyId(null);
    }
  };

  const instantLottery = async () => {
    const confirmed = await swalConfirm({
      title: 'Instant Generate Result?',
      text: 'Generate and settle results for the next upcoming Lottery slot now?',
      confirmText: 'Yes, Generate',
      icon: 'warning',
    });
    if (!confirmed) return;
    const { ok, data: res } = await adminFetch('/api/admin/results/instant-generate', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    loadDashboard();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Executive Dashboard...
      </div>
    );
  }

  const k = data.kpis;
  const kpiCards = [
    {
      label: 'Total Players',
      val: k.total_players,
      sub: (
        <span className="text-success">
          <i className="fa-solid fa-circle-dot me-1"></i> {k.active_players} Active
        </span>
      ),
      icon: 'fa-solid fa-users',
      border: '#0284c7',
      iconBg: 'rgba(2,132,199,0.12)',
      iconColor: '#0284c7',
    },
    {
      label: 'Wallet Exposure',
      val: `₹${fmtMoney(k.wallet_exposure)}`,
      sub: 'Total in player wallets',
      icon: 'fa-solid fa-wallet',
      border: '#0ea5e9',
      iconBg: 'rgba(14,165,233,0.12)',
      iconColor: '#0ea5e9',
    },
    {
      label: 'Total Deposits',
      val: `₹${fmtMoney(k.total_deposits)}`,
      sub: (
        <span className="text-success">
          <i className="fa-solid fa-check me-1"></i> {k.approved_deposits_count} Approved
        </span>
      ),
      icon: 'fa-solid fa-circle-arrow-down',
      border: '#10b981',
      iconBg: 'rgba(16,185,129,0.12)',
      iconColor: '#10b981',
    },
    {
      to: '/payments/deposits?status=pending',
      label: 'Pending Deposits',
      val: k.pending_deposits,
      sub: `₹${fmtMoney(k.pending_deposits_amount)} waiting`,
      icon: 'fa-solid fa-money-bill-transfer',
      border: k.pending_deposits > 0 ? '#ef4444' : '#cbd5e1',
      iconBg: 'rgba(239,68,68,0.12)',
      iconColor: '#ef4444',
    },
    {
      label: 'Total Withdrawals',
      val: `₹${fmtMoney(k.total_withdrawals)}`,
      sub: `${k.settled_withdrawals_count} Settled Payouts`,
      icon: 'fa-solid fa-arrow-up-from-bracket',
      border: '#f59e0b',
      iconBg: 'rgba(245,158,11,0.12)',
      iconColor: '#f59e0b',
    },
    {
      to: '/payments/withdrawals?status=pending',
      label: 'Pending Withdrawals',
      val: k.pending_withdrawals,
      sub: `₹${fmtMoney(k.pending_withdrawals_amount)} to pay`,
      icon: 'fa-solid fa-clock',
      border: k.pending_withdrawals > 0 ? '#f59e0b' : '#cbd5e1',
      iconBg: 'rgba(245,158,11,0.12)',
      iconColor: '#f59e0b',
    },
    {
      label: 'Adjusted Balance',
      val: `₹${fmtMoney(k.adjusted_balance)}`,
      sub: `+₹${fmtMoney(k.adjusted_credits, 0)} Cr | -₹${fmtMoney(k.adjusted_debits, 0)} Dr`,
      icon: 'fa-solid fa-sliders',
      border: '#7c3aed',
      iconBg: 'rgba(124,58,237,0.12)',
      iconColor: '#7c3aed',
    },
    {
      label: 'Total Bets Wagered',
      val: `₹${fmtMoney(k.total_bets_wagered)}`,
      sub: `${k.total_bets_count} Total Bets Placed`,
      icon: 'fa-solid fa-coins',
      border: '#64748b',
      iconBg: 'rgba(100,116,139,0.12)',
      iconColor: '#64748b',
    },
    {
      label: 'Total Won (Payouts)',
      val: `₹${fmtMoney(k.total_won)}`,
      sub: `${k.total_won_count} Winning Bets`,
      icon: 'fa-solid fa-trophy',
      border: '#059669',
      iconBg: 'rgba(5,150,105,0.12)',
      iconColor: '#059669',
    },
    {
      label: 'Platform GGR',
      val: `₹${fmtMoney(k.net_ggr)}`,
      sub: k.net_ggr >= 0 ? 'House Profit' : 'Player Surplus',
      icon: 'fa-solid fa-chart-line',
      border: k.net_ggr >= 0 ? '#10b981' : '#ef4444',
      iconBg: k.net_ggr >= 0 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
      iconColor: k.net_ggr >= 0 ? '#10b981' : '#ef4444',
    },
    {
      label: "Today's Turnover",
      val: `₹${fmtMoney(k.today_turnover)}`,
      sub: `${k.today_bets_count} Bets Today`,
      icon: 'fa-solid fa-dice',
      border: '#06b6d4',
      iconBg: 'rgba(6,182,212,0.12)',
      iconColor: '#06b6d4',
    },
    {
      label: "Today's Profit / Loss",
      val: `${k.today_profit >= 0 ? '+₹' : '-₹'}${fmtMoney(Math.abs(k.today_profit))}`,
      sub: `Won: ₹${fmtMoney(k.today_won)}`,
      icon: 'fa-solid fa-scale-balanced',
      border: k.today_profit >= 0 ? '#10b981' : '#ef4444',
      iconBg: k.today_profit >= 0 ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
      iconColor: k.today_profit >= 0 ? '#10b981' : '#ef4444',
    },
  ];

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Top 12 KPI Stat Cards */}
      <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 row-cols-xxl-6 g-3 mb-4">
        {kpiCards.map((c) => {
          const inner = (
            <div
              className="card border-0 shadow-sm rounded-4 p-3 h-100 bg-white"
              style={{ borderLeft: `4px solid ${c.border} !important`, borderLeftWidth: '4px', borderLeftStyle: 'solid', borderLeftColor: c.border }}
            >
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div className="min-w-0">
                  <div className="text-muted fw-bold text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                    {c.label}
                  </div>
                  <div className="fs-5 fw-bold text-dark font-monospace mt-1 text-truncate">{c.val}</div>
                  <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                    {c.sub}
                  </div>
                </div>
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: '40px', height: '40px', background: c.iconBg, color: c.iconColor }}
                >
                  <i className={c.icon}></i>
                </div>
              </div>
            </div>
          );

          return (
            <div key={c.label} className="col">
              {c.to ? (
                <Link to={c.to} className="text-decoration-none d-block h-100">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </div>
          );
        })}
      </div>

      {/* Live Lottery Timing Banner */}
      <div className="card-custom mb-4 border-info">
        <div
          className="card-custom-body py-3 px-4 d-flex flex-wrap align-items-center justify-content-between gap-3"
          style={{ background: 'linear-gradient(90deg, rgba(14,165,233,0.08) 0%, rgba(2,132,199,0.03) 100%)' }}
        >
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <span className="badge bg-info text-dark rounded-pill px-3 py-2 fw-bold">
              <i className="fa-solid fa-circle text-danger me-1" style={{ fontSize: '0.55rem' }}></i> LIVE ENGINE
            </span>
            <div>
              <div className="fw-bold text-dark">
                2-Digit Slot ({data.lottery_timing?.date}) &bull; Last Published:{' '}
                <span className="font-monospace text-primary">{data.lottery_timing?.current_slot || '—'}</span> &bull; Next Slot:{' '}
                <span className="font-monospace text-success">{data.lottery_timing?.next_slot || '—'}</span>
              </div>
              <small className="text-muted">
                Auto-generates 2 min early{' '}
                {data.lottery_timing?.gen_datetime ? `at ${fmtIst(data.lottery_timing.gen_datetime)}` : ''}
              </small>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Link to="/results" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
              <i className="fa-solid fa-sliders me-1"></i> Open Result Control
            </Link>
            <button type="button" onClick={instantLottery} className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark shadow-sm">
              <i className="fa-solid fa-bolt me-1"></i> Instant Generate &amp; Pay
            </button>
          </div>
        </div>
      </div>

      {/* Lower Section 1: Recent Deposits & Withdrawals */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-money-bill-transfer text-success"></i>
                <span>Recent Deposit Requests</span>
              </h6>
              <div className="d-flex gap-2">
                <Link to="/payments/daily" className="btn btn-sm btn-outline-info rounded-pill px-2 fw-bold">
                  <i className="fa-solid fa-calendar-days me-1"></i> Daily
                </Link>
                <Link to="/payments/deposits" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
                  View All
                </Link>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted">
                  <tr>
                    <th>Player</th>
                    <th>Amount</th>
                    <th>UTR / Ref</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_deposits.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted py-4">
                        No recent deposits found.
                      </td>
                    </tr>
                  ) : (
                    data.recent_deposits.map((d) => (
                      <tr key={d._id}>
                        <td>
                          {d.user?._id ? (
                            <Link to={`/ledger/${d.user._id}`} className="fw-bold text-dark text-decoration-none">
                              {d.user.name}
                            </Link>
                          ) : (
                            <span className="fw-bold">User</span>
                          )}
                          <div className="text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                            {d.user?.phone || '-'}
                          </div>
                        </td>
                        <td className="font-monospace fw-bold text-success">+₹{fmtMoney(d.amount)}</td>
                        <td>
                          <span className="badge bg-light text-dark border font-monospace">{d.utrNumber || '-'}</span>
                          <div className="text-muted" style={{ fontSize: '0.68rem' }}>
                            {d.paymentMethod || 'UPI'}
                          </div>
                        </td>
                        <td>
                          {d.status === 'approved' || d.status === 'completed' ? (
                            <span className="badge bg-success-subtle text-success rounded-pill">Approved</span>
                          ) : d.status === 'rejected' ? (
                            <span className="badge bg-danger-subtle text-danger rounded-pill">Rejected</span>
                          ) : (
                            <span className="badge bg-warning-subtle text-warning rounded-pill">Pending</span>
                          )}
                        </td>
                        <td className="text-end">
                          {d.status === 'pending' ? (
                            <button
                              type="button"
                              disabled={busyId === d._id}
                              onClick={() => quickApproveDeposit(d._id, d.amount)}
                              className="btn btn-sm btn-success rounded-pill px-2 py-1"
                              title="Quick Approve"
                            >
                              <i className="fa-solid fa-check"></i>
                            </button>
                          ) : (
                            <Link to="/payments/deposits" className="btn btn-sm btn-outline-secondary rounded-pill px-2 py-1">
                              <i className="fa-solid fa-eye"></i>
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-arrow-up-from-bracket text-warning"></i>
                <span>Recent Withdrawal Requests</span>
              </h6>
              <Link to="/payments/withdrawals" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
                View All
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted">
                  <tr>
                    <th>Player</th>
                    <th>Amount</th>
                    <th>Bank / UPI</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_withdrawals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted py-4">
                        No recent withdrawals found.
                      </td>
                    </tr>
                  ) : (
                    data.recent_withdrawals.map((w) => (
                      <tr key={w._id}>
                        <td>
                          {w.user?._id ? (
                            <Link to={`/ledger/${w.user._id}`} className="fw-bold text-dark text-decoration-none">
                              {w.user.name}
                            </Link>
                          ) : (
                            <span className="fw-bold">User</span>
                          )}
                          <div className="text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                            {w.user?.phone || '-'}
                          </div>
                        </td>
                        <td className="font-monospace fw-bold text-danger">₹{fmtMoney(w.amount)}</td>
                        <td className="text-truncate" style={{ maxWidth: '140px' }}>
                          {w.accountDetails || w.accountNumber || 'UPI QR'}
                        </td>
                        <td>
                          {w.status === 'approved' || w.status === 'completed' ? (
                            <span className="badge bg-success-subtle text-success rounded-pill">Paid</span>
                          ) : w.status === 'rejected' ? (
                            <span className="badge bg-danger-subtle text-danger rounded-pill">Rejected</span>
                          ) : (
                            <span className="badge bg-warning-subtle text-warning rounded-pill">Pending</span>
                          )}
                        </td>
                        <td className="text-end">
                          <Link to="/payments/withdrawals" className="btn btn-sm btn-outline-primary rounded-pill px-2 py-1">
                            <i className="fa-solid fa-arrow-right"></i>
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Section 2: Latest Wagers & Latest Wins */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-gamepad text-primary"></i>
                <span>Latest Wagers Placed (All Games)</span>
                <span className="badge bg-primary-subtle text-primary rounded-pill small">{k.total_bets_count} Total Bets</span>
              </h6>
              <Link to="/bets" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
                All Bets
              </Link>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted">
                  <tr>
                    <th>Player</th>
                    <th>Game &amp; Description</th>
                    <th>Bet Amount</th>
                    <th className="text-end">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_wagers || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        No wagers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recent_wagers.map((t) => (
                      <tr key={t._id}>
                        <td className="fw-bold">{t.user?.name || 'User'}</td>
                        <td>
                          <div>{t.adminNotes || t.notes || 'Bet Placed'}</div>
                          <small className="text-muted font-monospace">#TXN-{String(t._id).slice(-6)}</small>
                        </td>
                        <td className="font-monospace fw-bold text-warning">₹{fmtMoney(t.amount)}</td>
                        <td className="text-end text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                          {fmtIst(t.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-trophy text-warning"></i>
                <span>Latest Winning Payouts</span>
                <span className="badge bg-success-subtle text-success rounded-pill small">{k.total_won_count} Total Wins</span>
              </h6>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted">
                  <tr>
                    <th>Player</th>
                    <th>Game &amp; Payout Description</th>
                    <th>Won Payout</th>
                    <th className="text-end">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_wins || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        No winning payouts recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recent_wins.map((t) => (
                      <tr key={t._id}>
                        <td className="fw-bold">{t.user?.name || 'User'}</td>
                        <td>
                          <div>{t.adminNotes || t.notes || 'Bet Won'}</div>
                          <small className="text-muted font-monospace">#TXN-{String(t._id).slice(-6)}</small>
                        </td>
                        <td className="font-monospace fw-bold text-success">+₹{fmtMoney(t.amount)}</td>
                        <td className="text-end text-muted font-monospace" style={{ fontSize: '0.72rem' }}>
                          {fmtIst(t.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Section 3: 11-Game Performance & Status Cards */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-layer-group text-primary"></i>
            <span>Platform Games Volume &amp; Revenue Matrix (11 Modules)</span>
          </h6>
        </div>
        <div className="card-custom-body">
          <div className="row g-3">
            {data.game_performance.map((g) => (
              <div key={g.key} className="col-sm-6 col-md-4 col-xl-3">
                <div className="card h-100 border rounded-4 shadow-sm p-3 bg-light bg-opacity-50">
                  <div className="d-flex align-items-center justify-content-between mb-2 gap-2">
                    <Link to={g.path} className="d-flex align-items-center gap-2 text-decoration-none text-dark fw-bold min-w-0">
                      <span
                        className="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0 text-white"
                        style={{ width: '32px', height: '32px', background: g.color || '#0284c7' }}
                      >
                        <i className={g.icon || 'fa-solid fa-gamepad'}></i>
                      </span>
                      <span className="text-truncate small">{g.name}</span>
                    </Link>
                    <span className={`badge rounded-pill ${g.is_active ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                      {g.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="row g-2 text-center small bg-white rounded-3 border p-2 mb-3">
                    <div className="col-4">
                      <div className="text-muted" style={{ fontSize: '0.65rem' }}>BETS / VOL</div>
                      <div className="fw-bold font-monospace">{g.count}</div>
                      <div className="text-primary font-monospace" style={{ fontSize: '0.7rem' }}>₹{fmtMoney(g.wagered, 0)}</div>
                    </div>
                    <div className="col-4 border-start border-end">
                      <div className="text-muted" style={{ fontSize: '0.65rem' }}>PAYOUTS</div>
                      <div className="fw-bold text-warning font-monospace" style={{ fontSize: '0.78rem' }}>
                        ₹{fmtMoney(g.won, 0)}
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="text-muted" style={{ fontSize: '0.65rem' }}>PROFIT</div>
                      <div className={`fw-bold font-monospace ${g.profit >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '0.78rem' }}>
                        ₹{fmtMoney(g.profit, 0)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto text-center">
                    <GameStatusToggle
                      gameKey={g.key}
                      isActive={g.is_active}
                      onToggled={({ ok, data: res }) => {
                        setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
                        loadDashboard();
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
