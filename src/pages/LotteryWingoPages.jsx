import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlashAlert, fmtIst, fmtMoney, GameStatusToggle } from '../components/AdminUI';
import { adminFetch } from '../utils/api';
import { swalConfirm } from '../utils/swal';

const SLOT_KEYS = ['XA', 'XB', 'XC', 'XD', 'XE', 'XF', 'XG', 'XH', 'XI', 'XJ'];

export function LotteryAdminPage({ onStatusesChange }) {
  const [date, setDate] = useState('');
  const [data, setData] = useState(null);
  const [slotTime, setSlotTime] = useState('');
  const [numbers, setNumbers] = useState(Object.fromEntries(SLOT_KEYS.map((k) => [k, '00'])));
  const [publishNow, setPublishNow] = useState(true);
  const [highlightedSlotKey, setHighlightedSlotKey] = useState('');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (selectedDate, selectedSlot) => {
    const q = new URLSearchParams();
    if (selectedDate) q.set('date', selectedDate);
    if (selectedSlot) q.set('slot_time', selectedSlot);
    const { ok, data: res } = await adminFetch(`/api/admin/results?${q.toString()}`);
    if (ok && res.success) {
      setData(res);
      if (!selectedDate && res.date) setDate(res.date);
      if (!selectedSlot && res.target_slot) setSlotTime(res.target_slot);
    }
  }, []);

  useEffect(() => {
    load(date, slotTime);
  }, [load, date, slotTime]);

  const randomizeAll = () => {
    const next = {};
    SLOT_KEYS.forEach((k) => {
      next[k] = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    });
    setNumbers(next);
  };

  const editSlotRow = (slotStr, existingResult) => {
    setSlotTime(slotStr);
    if (existingResult) {
      const next = {};
      SLOT_KEYS.forEach((k) => {
        next[k] = existingResult[k] || '00';
      });
      setNumbers(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setWinningNumber = (slotKey, chosenNumber) => {
    setNumbers((prev) => ({ ...prev, [slotKey]: String(chosenNumber).padStart(2, '0') }));
    setPublishNow(true);
    setHighlightedSlotKey(slotKey);
    setTimeout(() => setHighlightedSlotKey(''), 1500);
  };

  const saveResult = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/results/manual', {
        method: 'POST',
        body: JSON.stringify({
          result_date: date || data?.date,
          slot_time: slotTime,
          publish_now: publishNow,
          numbers,
        }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load(date, slotTime);
    } finally {
      setSaving(false);
    }
  };

  const instantGenerate = async () => {
    const confirmed = await swalConfirm({
      title: 'Instant Generate Result?',
      text: 'Generate and settle result for the next upcoming Lottery slot immediately?',
      confirmText: 'Yes, Generate',
      icon: 'warning',
    });
    if (!confirmed) return;
    const { ok, data: res } = await adminFetch('/api/admin/results/instant-generate', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load(date, slotTime);
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading 2-Digit Lottery Control...
      </div>
    );
  }

  const resultsBySlot = Object.fromEntries((data.results || []).map((r) => [r.slotTime, r]));
  const betsOnTarget = data.bets_on_target || [];
  const totalTargetWager = betsOnTarget.reduce((s, b) => s + Number(b.amount || 0), 0);
  const potentialMaxPayout = betsOnTarget.reduce((s, b) => s + Number(b.amount || 0) * Number(data.win_multiplier || 90), 0);

  return (
    <div>
      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Top Action Strip matching admin/results/index.blade.php */}
      <div className="card-custom bg-light mb-4">
        <div className="card-custom-body py-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="badge bg-primary rounded-pill px-3 py-1 fw-bold">
                Next Upcoming Slot: {data.next_upcoming_slot?.slot_time || '—'}
              </span>
              {data.next_upcoming_slot?.gen_datetime && (
                <small className="text-muted">Auto-gen at {fmtIst(data.next_upcoming_slot.gen_datetime)}</small>
              )}
            </div>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <GameStatusToggle
              gameKey="lottery"
              isActive={Boolean(data.is_active)}
              onToggled={({ ok, data: res }) => {
                setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
                if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
                load(date, slotTime);
              }}
            />
            <Link to="/winners/lottery" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
              <i className="fa-solid fa-trophy me-1"></i> View Winner List
            </Link>
            <button type="button" onClick={instantGenerate} className="btn btn-sm btn-danger rounded-pill px-3 fw-bold shadow-sm">
              <i className="fa-solid fa-bolt me-1"></i> Instant Generate &amp; Pay
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: Manual Result Override + Player Bets on Target Slot */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-sliders text-primary"></i>
                <span>Manual Result Override (XA – XJ)</span>
              </h6>
              <button type="button" onClick={randomizeAll} className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold">
                <i className="fa-solid fa-shuffle me-1"></i> Randomize All
              </button>
            </div>
            <div className="card-custom-body">
              <form onSubmit={saveResult}>
                <div className="row g-2 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-bold text-muted">Result Date</label>
                    <input type="date" className="form-control font-monospace" value={date} onChange={(e) => setDate(e.target.value)} />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-bold text-muted">Target Draw Slot</label>
                    <select className="form-select font-monospace fw-bold" value={slotTime} onChange={(e) => setSlotTime(e.target.value)}>
                      {(data.slots || []).map((s) => (
                        <option key={s.slotTime} value={s.slotTime}>
                          {s.slotTime}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="row row-cols-2 row-cols-sm-5 g-2 mb-3">
                  {SLOT_KEYS.map((k) => (
                    <div key={k} className="col">
                      <div
                        className={`p-2 rounded-3 border text-center ${
                          highlightedSlotKey === k ? 'bg-success bg-opacity-25 border-success' : 'bg-light'
                        }`}
                      >
                        <div className="small fw-bold text-muted mb-1">{k}</div>
                        <input
                          type="text"
                          maxLength={2}
                          required
                          className="form-control text-center font-monospace fs-5 fw-bold"
                          value={numbers[k] ?? '00'}
                          onChange={(e) => setNumbers({ ...numbers, [k]: e.target.value.replace(/\D/g, '').slice(0, 2) })}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="pubNow"
                      checked={publishNow}
                      onChange={(e) => setPublishNow(e.target.checked)}
                    />
                    <label className="form-check-label small fw-bold text-danger" htmlFor="pubNow">
                      Publish &amp; Settle Payouts Immediately
                    </label>
                  </div>
                  <button type="submit" disabled={saving} className="btn btn-primary rounded-pill px-4 fw-bold">
                    <i className="fa-solid fa-floppy-disk me-1"></i>
                    {saving ? 'Saving...' : publishNow ? 'Publish & Settle Now' : 'Save Scheduled Preset'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-ticket text-warning"></i>
                <span>Bets on {slotTime || '-'}</span>
              </h6>
              <span className="badge bg-primary-subtle text-primary rounded-pill">{betsOnTarget.length} Tickets</span>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-3">
                <div className="col-6">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">TOTAL WAGERS</div>
                    <div className="fw-bold font-monospace text-warning">₹{fmtMoney(totalTargetWager)}</div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="small text-muted fw-bold">MAX LIABILITY ({data.win_multiplier || 90}x)</div>
                    <div className="fw-bold font-monospace text-danger">₹{fmtMoney(potentialMaxPayout)}</div>
                  </div>
                </div>
              </div>

              <div className="table-responsive" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light text-muted sticky-top">
                    <tr>
                      <th>Player</th>
                      <th>Ticket</th>
                      <th>Stake</th>
                      <th className="text-end">Pick</th>
                    </tr>
                  </thead>
                  <tbody>
                    {betsOnTarget.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-4 text-muted">
                          No player bets on this slot yet.
                        </td>
                      </tr>
                    ) : (
                      betsOnTarget.map((b) => (
                        <tr key={b._id}>
                          <td className="fw-bold">{b.user?.name || 'User'}</td>
                          <td>
                            <span className="badge bg-dark font-monospace">
                              {b.slotKey}: {b.chosenNumber}
                            </span>
                          </td>
                          <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.amount)}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              onClick={() => setWinningNumber(b.slotKey, b.chosenNumber)}
                              className="btn btn-xs btn-outline-success rounded-pill py-0 px-2 small fw-bold"
                            >
                              Make Winner
                            </button>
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
      </div>

      {/* Row 2: Daily Slot Sequence (14 cols) */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-table-cells text-info"></i>
            <span>Daily Slot Sequence ({data.date})</span>
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small text-center">
            <thead className="table-light text-muted">
              <tr>
                <th className="text-start">Time Slot</th>
                {SLOT_KEYS.map((k) => (
                  <th key={k}>{k}</th>
                ))}
                <th>Mode</th>
                <th>Status</th>
                <th className="text-end">Edit</th>
              </tr>
            </thead>
            <tbody>
              {(data.slots || []).map((s) => {
                const res = resultsBySlot[s.slotTime];
                return (
                  <tr key={s.slotTime}>
                    <td className="text-start font-monospace fw-bold">{s.slotTime}</td>
                    {SLOT_KEYS.map((k) => (
                      <td key={k} className="font-monospace fw-bold">
                        {res ? <span className="badge bg-light text-dark border">{res[k]}</span> : <span className="text-muted">—</span>}
                      </td>
                    ))}
                    <td>
                      {res ? (
                        <span className={`badge ${res.isManual ? 'bg-danger-subtle text-danger' : 'bg-info-subtle text-info'}`}>
                          {res.isManual ? 'Manual' : 'Auto'}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {res ? (
                        <span className={`badge ${res.status === 'published' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning'}`}>
                          {res.status}
                        </span>
                      ) : (
                        <span className="badge bg-secondary-subtle text-secondary">Pending</span>
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => editSlotRow(s.slotTime, res)}
                        className="btn btn-sm btn-outline-primary rounded-pill px-2 py-0"
                      >
                        <i className="fa-solid fa-pen"></i>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Recent Winners for Selected Date */}
      <div className="card-custom">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-trophy text-warning"></i>
            <span>Recent Winners on {data.date}</span>
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Player</th>
                <th>Slot</th>
                <th>Ticket</th>
                <th>Stake</th>
                <th>Payout</th>
                <th className="text-end">Time</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_winners || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-4 text-muted">
                    No winning bets for {data.date}.
                  </td>
                </tr>
              ) : (
                data.recent_winners.map((w) => (
                  <tr key={w._id}>
                    <td className="fw-bold">
                      {w.user?.name || 'User'} <small className="text-muted">({w.user?.phone || '-'})</small>
                    </td>
                    <td className="font-monospace">{w.slotTime}</td>
                    <td>
                      <span className="badge bg-dark font-monospace">
                        {w.slotKey}: {w.chosenNumber}
                      </span>
                    </td>
                    <td className="font-monospace text-warning fw-bold">₹{fmtMoney(w.amount)}</td>
                    <td className="font-monospace text-success fw-bold">+₹{fmtMoney(w.winAmount)}</td>
                    <td className="text-end text-muted font-monospace">{fmtIst(w.createdAt)}</td>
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

const COMBO_BUTTONS = [
  { key: 'green_big', color: 'green', size: 'big', label: 'Green + Big (7,9)', cls: 'btn-success' },
  { key: 'green_small', color: 'green', size: 'small', label: 'Green + Small (1,3)', cls: 'btn-outline-success' },
  { key: 'red_big', color: 'red', size: 'big', label: 'Red + Big (6,8)', cls: 'btn-danger' },
  { key: 'red_small', color: 'red', size: 'small', label: 'Red + Small (2,4)', cls: 'btn-outline-danger' },
  { key: 'violet_big', color: 'violet', size: 'big', label: 'Violet + Big (5)', cls: 'btn-purple' },
  { key: 'violet_small', color: 'violet', size: 'small', label: 'Violet + Small (0)', cls: 'btn-outline-purple' },
];

export function WingoAdminPage({ onStatusesChange }) {
  const [gameType, setGameType] = useState('30s');
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch(`/api/admin/wingo?type=${gameType}`);
    if (ok && res.success) setData(res);
  }, [gameType]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 1500);
    return () => clearInterval(timer);
  }, [load]);

  const lockTarget = async (payload) => {
    if (!data?.period?.periodId) return;
    setBusy(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/wingo/manual-target', {
        method: 'POST',
        body: JSON.stringify({ period_id: data.period.periodId, ...payload }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load();
    } finally {
      setBusy(false);
    }
  };

  const clearManual = async () => {
    if (!data?.period?.periodId) return;
    setBusy(true);
    try {
      const { ok, data: res } = await adminFetch('/api/admin/wingo/clear-manual', {
        method: 'POST',
        body: JSON.stringify({ period_id: data.period.periodId }),
      });
      setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
      load();
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading WinGo Control...
      </div>
    );
  }

  const p = data.period || {};
  const matrix = data.exposure_matrix || [];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-gamepad text-info me-2"></i> WinGo Color Game Control ({gameType.toUpperCase()})
          </h4>
          <small className="text-muted">Live exposure matrix, color/size/number targeting, and period settlement history.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="wingo"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/wingo" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-award me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Mode Tabs */}
      <ul className="nav nav-pills nav-fill bg-white border rounded-pill p-1 mb-4 shadow-sm">
        {['30s', '1m', '3m', '5m'].map((t) => (
          <li key={t} className="nav-item">
            <button
              type="button"
              onClick={() => setGameType(t)}
              className={`nav-link rounded-pill fw-bold small py-2 ${gameType === t ? 'active' : 'text-dark'}`}
            >
              WinGo {t.toUpperCase()}
            </button>
          </li>
        ))}
      </ul>

      {/* Row 1: Period Status & Master Result Controller */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="card-custom-title mb-0">
                  <i className="fa-solid fa-bolt text-warning"></i> Live Period Status
                </h6>
                <span className="badge bg-dark text-warning font-monospace">#{p.periodId}</span>
              </div>
              <span className={`badge rounded-pill px-3 ${data.is_locked ? 'bg-danger' : 'bg-success'}`}>
                {data.is_locked ? 'Locked (Drawing)' : 'Betting Open'}
              </span>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-3">
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TIME LEFT</div>
                    <div className="fs-4 fw-bold font-monospace text-danger">{data.remaining_seconds}s</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TOTAL BETS</div>
                    <div className="fs-4 fw-bold font-monospace">{data.active_bets.length}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>POOL</div>
                    <div className="fs-5 fw-bold font-monospace text-warning">₹{fmtMoney(data.total_pool, 0)}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>SAFEST NO.</div>
                    <div className="fs-4 fw-bold font-monospace text-success">#{data.safest_number ?? 0}</div>
                  </div>
                </div>
              </div>

              {p.isManual ? (
                <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-2 mb-0">
                  <div className="small fw-bold">
                    <i className="fa-solid fa-lock me-1"></i> MANUAL LOCK ACTIVE:
                    {p.manualNumber !== null && p.manualNumber !== undefined ? ` Number #${p.manualNumber}` : ''}
                    {p.manualColor ? ` Color ${p.manualColor.toUpperCase()}` : ''}
                    {p.manualSize ? ` Size ${p.manualSize.toUpperCase()}` : ''}
                  </div>
                  <button type="button" disabled={busy} onClick={clearManual} className="btn btn-sm btn-outline-danger rounded-pill fw-bold">
                    Reset to Auto Mode
                  </button>
                </div>
              ) : (
                <div className="alert alert-info mb-0 small">
                  <i className="fa-solid fa-robot me-1"></i> <strong>AUTO RISK MODE:</strong> Lowest payout number (#{data.safest_number ?? 0}) favored when house protection triggers.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-crosshairs text-danger"></i> Master Result Controller
              </h6>
            </div>
            <div className="card-custom-body small">
              <div className="mb-3">
                <div className="fw-bold text-muted mb-1">1. Force Color</div>
                <div className="d-flex gap-2">
                  <button type="button" disabled={busy} onClick={() => lockTarget({ target_mode: 'color', manual_color: 'green' })} className="btn btn-sm btn-success flex-grow-1 rounded-pill fw-bold">
                    GREEN
                  </button>
                  <button type="button" disabled={busy} onClick={() => lockTarget({ target_mode: 'color', manual_color: 'violet' })} className="btn btn-sm btn-purple flex-grow-1 rounded-pill fw-bold">
                    VIOLET
                  </button>
                  <button type="button" disabled={busy} onClick={() => lockTarget({ target_mode: 'color', manual_color: 'red' })} className="btn btn-sm btn-danger flex-grow-1 rounded-pill fw-bold">
                    RED
                  </button>
                </div>
              </div>

              <div className="mb-3">
                <div className="fw-bold text-muted mb-1">1b. Force Size</div>
                <div className="d-flex gap-2">
                  <button type="button" disabled={busy} onClick={() => lockTarget({ target_mode: 'size', manual_size: 'big' })} className="btn btn-sm btn-warning flex-grow-1 rounded-pill fw-bold text-dark">
                    BIG (5–9)
                  </button>
                  <button type="button" disabled={busy} onClick={() => lockTarget({ target_mode: 'size', manual_size: 'small' })} className="btn btn-sm btn-info flex-grow-1 rounded-pill fw-bold text-dark">
                    SMALL (0–4)
                  </button>
                </div>
              </div>

              <div className="mb-3">
                <div className="fw-bold text-muted mb-1">2. Color + Size Combos</div>
                <div className="row g-1">
                  {COMBO_BUTTONS.map((cb) => (
                    <div key={cb.key} className="col-6">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => lockTarget({ target_mode: 'combination', manual_color: cb.color, manual_size: cb.size })}
                        className={`btn btn-xs ${cb.cls} w-100 rounded-pill py-1 fw-bold`}
                        style={{ fontSize: '0.7rem' }}
                      >
                        {cb.label}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="fw-bold text-muted mb-1">3. Exact Ball Override (0–9)</div>
                <div className="row row-cols-5 g-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <div key={n} className="col">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => lockTarget({ target_mode: 'number', manual_number: n })}
                        className={`btn btn-sm w-100 font-monospace fw-bold ${
                          p.isManual && p.manualNumber === n ? 'btn-danger' : 'btn-outline-dark'
                        }`}
                      >
                        {n}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Numbers 0-9 Risk & Exposure Matrix */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-table-list text-primary"></i> Numbers 0–9 Risk &amp; Exposure Matrix
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Number</th>
                <th>Color</th>
                <th>Size</th>
                <th>Winning Bets</th>
                <th>Total Payout Liability</th>
                <th>Net House Profit</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.number} className={row.number === data.safest_number ? 'table-success bg-opacity-25' : ''}>
                  <td className="font-monospace fw-bold fs-6">#{row.number}</td>
                  <td>
                    <span className="badge bg-dark text-uppercase">{row.color.replace('_', ' + ')}</span>
                  </td>
                  <td className="text-uppercase fw-bold">{row.size}</td>
                  <td className="font-monospace">{row.count}</td>
                  <td className="font-monospace text-danger fw-bold">₹{fmtMoney(row.total_payout)}</td>
                  <td className={`font-monospace fw-bold ${row.net_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                    ₹{fmtMoney(row.net_profit)}
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => lockTarget({ target_mode: 'number', manual_number: row.number })}
                      className="btn btn-sm btn-outline-primary rounded-pill px-3 fw-bold"
                    >
                      Lock as Winner
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Split 6/6 Active Bets & Recent Periods */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Current Period Live Bets ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '360px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Player</th>
                    <th>Selection</th>
                    <th>Stake</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.active_bets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">
                        No bets in this period yet.
                      </td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold">{b.user?.name || 'User'}</td>
                        <td className="text-uppercase font-monospace">
                          {b.betType}: {b.betSelection}
                        </td>
                        <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.amount)}</td>
                        <td className="text-end text-uppercase fw-bold">{b.status}</td>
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
                <i className="fa-solid fa-clock-rotate-left text-info"></i> Recent Completed Periods
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '360px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Period</th>
                    <th>Result</th>
                    <th>Bets</th>
                    <th>Pool</th>
                    <th className="text-end">Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_periods || []).map((pr) => (
                    <tr key={pr._id}>
                      <td className="font-monospace fw-bold">#{pr.periodId}</td>
                      <td>
                        <span className="badge bg-dark font-monospace">
                          #{pr.winningNumber} • {pr.winningColor} • {pr.winningSize}
                        </span>
                      </td>
                      <td className="font-monospace">{pr.totalBetsCount}</td>
                      <td className="font-monospace text-warning">₹{fmtMoney(pr.totalBetAmount, 0)}</td>
                      <td className="text-end font-monospace text-success">₹{fmtMoney(pr.totalPayoutAmount, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
