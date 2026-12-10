import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { FlashAlert, fmtIst, fmtMoney, GameStatusToggle } from '../components/AdminUI';
import { API_BASE, adminFetch, getAdminToken } from '../utils/api';

const PLAYER_URL = import.meta.env.VITE_PLAYER_URL || 'http://localhost:5173';
const PRESETS = ['1.05', '1.20', '1.50', '2.00', '3.00', '5.00', '10.00'];

export default function AviatorPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [crashInput, setCrashInput] = useState('1.50');
  const [minBet, setMinBet] = useState('10');
  const [maxBet, setMaxBet] = useState('50000');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const initLimitsRef = useRef(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/aviator/status');
    if (ok && res.success) {
      setData(res);
      if (!initLimitsRef.current && res.settings) {
        initLimitsRef.current = true;
        setMinBet(String(res.settings.aviator_min_bet ?? 10));
        setMaxBet(String(res.settings.aviator_max_bet ?? 50000));
      }
    }
  }, []);

  useEffect(() => {
    load();
    const socket = io(API_BASE || undefined, {
      transports: ['websocket', 'polling'],
      auth: { token: getAdminToken() },
    });
    socket.on('aviator:admin-state', (payload) => {
      if (!payload?.success) return;
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          round_data: {
            ...(prev.round_data || {}),
            round_id: payload.round_id ?? prev.round_data?.round_id,
            status: payload.status ?? prev.round_data?.status,
            current_multiplier: payload.current_multiplier ?? prev.round_data?.current_multiplier,
            crash_multiplier: payload.crash_multiplier ?? prev.round_data?.crash_multiplier,
            remaining_betting_seconds:
              payload.remaining_betting_seconds ?? prev.round_data?.remaining_betting_seconds,
            remaining_cooldown_seconds:
              payload.remaining_cooldown_seconds ?? prev.round_data?.remaining_cooldown_seconds,
            is_manual: payload.is_manual ?? prev.round_data?.is_manual,
          },
          settings: {
            ...(prev.settings || {}),
            is_aviator_active:
              typeof payload.is_active === 'boolean'
                ? payload.is_active
                : prev.settings?.is_aviator_active,
          },
        };
      });
    });
    const timer = setInterval(load, 1500);
    return () => {
      socket.disconnect();
      clearInterval(timer);
    };
  }, [load]);

  const setManualCrash = async (valStr) => {
    const val = Number(valStr);
    if (!Number.isFinite(val) || val < 1.0 || val > 500.0) {
      setMsg({ type: 'error', text: 'Crash point must be between 1.00x and 500.00x.' });
      return;
    }
    setSaving(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/aviator/set-manual', {
        method: 'POST',
        body: JSON.stringify({ round_id: data?.round_data?.round_id, crash_multiplier: val }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load();
    } finally {
      setSaving(false);
    }
  };

  const clearManual = async () => {
    setSaving(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/aviator/clear-manual', { method: 'POST' });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load();
    } finally {
      setSaving(false);
    }
  };

  const saveLimits = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/aviator/settings', {
        method: 'POST',
        body: JSON.stringify({ aviator_min_bet: Number(minBet), aviator_max_bet: Number(maxBet) }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load();
    } finally {
      setSaving(false);
    }
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Aviator Control Hub...
      </div>
    );
  }

  const rd = data.round_data || {};
  const exp = data.exposure || {};
  const settings = data.settings || {};
  const standingLock = settings.aviator_manual_multiplier;
  const activeBets = data.active_bets || [];
  const recentRounds = data.recent_rounds || [];

  return (
    <div>
      {/* Header matching aviator/index.blade.php */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-plane-departure text-danger me-2"></i> Aviator Live Control &amp; Crash Hub
          </h4>
          <small className="text-muted">Monitor live round flight, override crash point, and manage betting risk.</small>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <GameStatusToggle
            gameKey="aviator"
            isActive={Boolean(settings.is_aviator_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (ok && res?.success && typeof res.is_active === 'boolean') {
                setData((prev) =>
                  prev
                    ? { ...prev, settings: { ...(prev.settings || {}), is_aviator_active: res.is_active } }
                    : prev
                );
              }
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/aviator" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
          <a href={`${PLAYER_URL}/aviator`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold">
            <i className="fa-solid fa-arrow-up-right-from-square me-1"></i> Open Player Arena
          </a>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: Manual Control + Exposure & Limits */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="card-custom-title mb-0">
                  <i className="fa-solid fa-crosshairs text-danger"></i>
                  <span>Live Flight &amp; Manual Crash Override</span>
                </h6>
                <span className="badge bg-dark text-warning font-monospace" id="adminActiveRoundId">
                  Round #{rd.round_id}
                </span>
              </div>
              <span
                id="adminActiveRoundStatus"
                className={`badge rounded-pill text-uppercase px-3 py-1 ${
                  rd.status === 'flying'
                    ? 'bg-success'
                    : rd.status === 'crashed'
                      ? 'bg-danger'
                      : 'bg-warning text-dark'
                }`}
              >
                {rd.status === 'flying' ? `FLYING • ${Number(rd.current_multiplier || 1).toFixed(2)}x` : rd.status}
              </span>
            </div>

            <div className="card-custom-body">
              {standingLock !== null && standingLock !== undefined ? (
                <div className="alert alert-danger border-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                  <div>
                    <div className="fw-bold">
                      <i className="fa-solid fa-lock me-1"></i> STANDING LOCK ACTIVE: All rounds crash at{' '}
                      <span className="font-monospace fs-5">{Number(standingLock).toFixed(2)}x</span>
                    </div>
                    <small>Active round + upcoming rounds are forced to crash at this exact point.</small>
                  </div>
                  <button type="button" disabled={saving} onClick={clearManual} className="btn btn-sm btn-outline-danger rounded-pill fw-bold">
                    <i className="fa-solid fa-unlock me-1"></i> Reset to Auto Mode
                  </button>
                </div>
              ) : rd.is_manual ? (
                <div className="alert alert-warning border-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                  <div>
                    <div className="fw-bold">
                      <i className="fa-solid fa-bullseye me-1"></i> SINGLE ROUND OVERRIDE:{' '}
                      <span className="font-monospace">{Number(rd.manual_crash_multiplier || 1).toFixed(2)}x</span>
                    </div>
                  </div>
                  <button type="button" disabled={saving} onClick={clearManual} className="btn btn-sm btn-outline-dark rounded-pill fw-bold">
                    Reset to Auto
                  </button>
                </div>
              ) : (
                <div className="alert alert-info border-info d-flex justify-content-between align-items-center mb-4 small">
                  <div>
                    <i className="fa-solid fa-robot me-1"></i> <strong>AUTO RANDOM MODE:</strong> Crash point is generated fairly / by House Profit engine.
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setManualCrash(crashInput);
                }}
                className="mb-3"
              >
                <label className="form-label fw-bold small text-muted">Set Forced Crash Point Multiplier (1.00x – 500.00x)</label>
                <div className="input-group input-group-lg">
                  <input
                    type="number"
                    step="0.01"
                    min="1.00"
                    max="500.00"
                    className="form-control font-monospace fw-bold"
                    value={crashInput}
                    onChange={(e) => setCrashInput(e.target.value)}
                  />
                  <span className="input-group-text fw-bold">x</span>
                  <button type="submit" disabled={saving} className="btn btn-danger fw-bold px-4">
                    <i className="fa-solid fa-lock me-1"></i> Lock Crash Point
                  </button>
                </div>
              </form>

              <div>
                <div className="small fw-bold text-muted mb-2">1-Click Quick Crash Presets:</div>
                <div className="d-flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setCrashInput(p);
                        setManualCrash(p);
                      }}
                      className={`btn btn-sm rounded-pill font-monospace fw-bold px-3 ${
                        Number(standingLock) === Number(p) ? 'btn-danger' : 'btn-outline-secondary'
                      }`}
                    >
                      {p}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-shield-halved text-primary"></i>
                <span>Live Risk Exposure &amp; Limits</span>
              </h6>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 mb-4">
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">TOTAL BETS</div>
                    <div className="fs-4 fw-bold font-monospace">{exp.total_bets_count || 0}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">TOTAL WAGERED</div>
                    <div className="fs-5 fw-bold font-monospace text-warning">₹{fmtMoney(exp.total_wagered)}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">PENDING EXPOSURE</div>
                    <div className="fs-5 fw-bold font-monospace text-danger">₹{fmtMoney(exp.pending_exposure)}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">PAID OUT WINNINGS</div>
                    <div className="fs-5 fw-bold font-monospace text-success">₹{fmtMoney(exp.total_cashed_out)}</div>
                  </div>
                </div>
              </div>

              <form onSubmit={saveLimits} className="border-top pt-3">
                <div className="fw-bold small text-dark mb-2">Betting Stake Limits</div>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label small text-muted fw-bold mb-1">Min Bet (₹)</label>
                    <input type="number" min="1" className="form-control font-monospace fw-bold" value={minBet} onChange={(e) => setMinBet(e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label small text-muted fw-bold mb-1">Max Bet (₹)</label>
                    <input type="number" min="10" className="form-control font-monospace fw-bold" value={maxBet} onChange={(e) => setMaxBet(e.target.value)} />
                  </div>
                </div>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm w-100 rounded-pill fw-bold py-2">
                  <i className="fa-solid fa-floppy-disk me-1"></i> Save Aviator Limits
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Live Bets Table */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-users text-primary"></i>
            <span>Live Bets in Current Round ({activeBets.length})</span>
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Player</th>
                <th>Phone</th>
                <th>Slot</th>
                <th>Bet Amount</th>
                <th>Auto Cashout</th>
                <th>Cashed Out At</th>
                <th>Payout</th>
                <th className="text-end">Status</th>
              </tr>
            </thead>
            <tbody>
              {activeBets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-4 text-muted">
                    No active bets in current round.
                  </td>
                </tr>
              ) : (
                activeBets.map((b) => (
                  <tr key={b.id}>
                    <td className="fw-bold">{b.player}</td>
                    <td className="font-monospace text-muted">{b.phone}</td>
                    <td>
                      <span className="badge bg-light text-dark border">Slot #{b.bet_slot}</span>
                    </td>
                    <td className="font-monospace fw-bold text-warning">₹{fmtMoney(b.amount)}</td>
                    <td className="font-monospace">{b.auto_cashout ? `${Number(b.auto_cashout).toFixed(2)}x` : '-'}</td>
                    <td className="font-monospace text-info fw-bold">
                      {b.cashout_multiplier ? `${Number(b.cashout_multiplier).toFixed(2)}x` : '-'}
                    </td>
                    <td className="font-monospace text-success fw-bold">
                      {b.win_amount > 0 ? `+₹${fmtMoney(b.win_amount)}` : '₹0.00'}
                    </td>
                    <td className="text-end">
                      <span
                        className={`badge rounded-pill text-uppercase ${
                          b.status === 'cashed_out'
                            ? 'bg-success-subtle text-success'
                            : b.status === 'crashed'
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-warning-subtle text-warning'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Recent Completed Rounds */}
      <div className="card-custom">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-clock-rotate-left text-info"></i>
            <span>Recent Completed Rounds</span>
          </h6>
          <span className="badge bg-dark rounded-pill">Last {recentRounds.length} Rounds</span>
        </div>
        <div className="table-responsive" style={{ maxHeight: '480px', overflowY: 'auto' }}>
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted sticky-top">
              <tr>
                <th>Round ID</th>
                <th>Crash Point</th>
                <th>Total Bets</th>
                <th>Wagered</th>
                <th>Paid Out</th>
                <th>Mode</th>
                <th className="text-end">Ended At</th>
              </tr>
            </thead>
            <tbody>
              {recentRounds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-muted">
                    No completed rounds yet.
                  </td>
                </tr>
              ) : (
                recentRounds.map((r) => (
                  <tr key={r.id}>
                    <td className="font-monospace fw-bold">#{r.round_id}</td>
                    <td>
                      <span
                        className={`badge font-monospace ${
                          r.crash_multiplier >= 10
                            ? 'bg-warning text-dark'
                            : r.crash_multiplier >= 2
                              ? 'bg-primary'
                              : 'bg-secondary'
                        }`}
                      >
                        {Number(r.crash_multiplier).toFixed(2)}x
                      </span>
                    </td>
                    <td className="font-monospace">{r.total_bets_count}</td>
                    <td className="font-monospace text-warning fw-bold">₹{fmtMoney(r.total_bet_amount)}</td>
                    <td className="font-monospace text-success fw-bold">₹{fmtMoney(r.total_payout_amount)}</td>
                    <td>
                      <span className={`badge ${r.is_manual ? 'bg-danger' : 'bg-light text-dark border'}`}>
                        {r.is_manual ? 'MANUAL' : 'AUTO'}
                      </span>
                    </td>
                    <td className="text-end text-muted font-monospace">{fmtIst(r.end_time)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
