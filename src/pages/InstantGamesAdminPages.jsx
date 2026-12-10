import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BootstrapPagination,
  BsModal,
  FlashAlert,
  fmtIst,
  fmtMoney,
  GameStatusToggle,
} from '../components/AdminUI';
import { adminFetch } from '../utils/api';

function formatCard(card) {
  if (!card) return '—';
  const suitIcons = { H: '♥', D: '♦', C: '♣', S: '♠' };
  return `${card.rank || ''}${suitIcons[card.suit] || card.suit || ''}`;
}

export function AndarBaharAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/andar-bahar');
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.multipliers) {
        initRef.current = true;
        setForm({
          andar_multiplier: res.multipliers.andar,
          bahar_multiplier: res.multipliers.bahar,
          andar_bahar_min_bet: res.multipliers.min_bet,
          andar_bahar_max_bet: res.multipliers.max_bet,
          andar_bahar_range_1_5: res.multipliers.range_1_5,
          andar_bahar_range_6_10: res.multipliers.range_6_10,
          andar_bahar_range_11_15: res.multipliers.range_11_15,
          andar_bahar_range_16_25: res.multipliers.range_16_25,
          andar_bahar_range_26_plus: res.multipliers.range_26_plus,
        });
      }
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 1500);
    return () => clearInterval(t);
  }, [load]);

  const setManualWinner = async (winner) => {
    const { ok, data: res } = await adminFetch('/api/admin/andar-bahar/manual-winner', {
      method: 'POST',
      body: JSON.stringify({ winner }),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const clearManual = async () => {
    const { ok, data: res } = await adminFetch('/api/admin/andar-bahar/clear-manual', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/andar-bahar/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Andar Bahar Control...
      </div>
    );
  }

  const r = data.round || {};
  const exp = data.exposure || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-layer-group text-warning me-2"></i> Andar Bahar Live Control
          </h4>
          <small className="text-muted">Live joker deal monitoring, winner lock override, and side-bet range multipliers.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="andar_bahar"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/andar-bahar" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: Control + Exposure */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-bolt text-danger"></i> Round #{r.roundId}
              </h6>
              <span className={`badge rounded-pill ${data.is_locked ? 'bg-danger' : 'bg-success'}`}>
                {data.is_locked ? 'Dealing / Locked' : 'Betting Open'}
              </span>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-4">
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TIME LEFT</div>
                    <div className="fs-4 fw-bold font-monospace text-danger">{data.remaining_seconds}s</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>JOKER CARD</div>
                    <div className="fs-4 fw-bold font-monospace text-primary">{formatCard(r.jokerCard)}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>CONTROL MODE</div>
                    <div className="fw-bold text-uppercase mt-1 small">{r.isManual ? 'MANUAL' : 'AUTO'}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TARGET WINNER</div>
                    <div className="fs-5 fw-bold text-uppercase text-danger">{r.winningSide || '-'}</div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={() => setManualWinner('andar')} className="btn btn-danger rounded-pill px-4 fw-bold flex-grow-1">
                  <i className="fa-solid fa-lock me-1"></i> FORCE ANDAR WIN
                </button>
                <button type="button" onClick={() => setManualWinner('bahar')} className="btn btn-primary rounded-pill px-4 fw-bold flex-grow-1">
                  <i className="fa-solid fa-lock me-1"></i> FORCE BAHAR WIN
                </button>
                <button type="button" onClick={clearManual} className="btn btn-outline-secondary rounded-pill px-3 fw-bold">
                  AUTO RANDOM
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-scale-balanced text-primary"></i> Live House Exposure
              </h6>
              <span className="badge bg-dark rounded-pill">
                Pool: ₹{fmtMoney(exp.total_pool)} ({exp.total_bets_count || 0})
              </span>
            </div>
            <div className="card-custom-body small">
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <div className="p-3 rounded-3 border bg-danger bg-opacity-10">
                    <div className="fw-bold text-danger">ANDAR ({exp.andar_bets_count || 0} bets)</div>
                    <div className="font-monospace">Stake: ₹{fmtMoney(exp.andar_amount)}</div>
                    <div className="font-monospace">Payout: ₹{fmtMoney(exp.andar_projected_payout)}</div>
                    <div className={`fw-bold font-monospace ${exp.house_profit_if_andar >= 0 ? 'text-success' : 'text-danger'}`}>
                      House P/L: ₹{fmtMoney(exp.house_profit_if_andar)}
                    </div>
                  </div>
                </div>
                <div className="col-6">
                  <div className="p-3 rounded-3 border bg-primary bg-opacity-10">
                    <div className="fw-bold text-primary">BAHAR ({exp.bahar_bets_count || 0} bets)</div>
                    <div className="font-monospace">Stake: ₹{fmtMoney(exp.bahar_amount)}</div>
                    <div className="font-monospace">Payout: ₹{fmtMoney(exp.bahar_projected_payout)}</div>
                    <div className={`fw-bold font-monospace ${exp.house_profit_if_bahar >= 0 ? 'text-success' : 'text-danger'}`}>
                      House P/L: ₹{fmtMoney(exp.house_profit_if_bahar)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="alert alert-success py-2 px-3 mb-0 fw-bold">
                <i className="fa-solid fa-robot me-1"></i> AI Risk Recommendation: Lock{' '}
                <span className="text-uppercase">{exp.safest_side || 'andar'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Multipliers & Limits Form */}
      {form && (
        <div className="card-custom mb-4">
          <div className="card-custom-header">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-sliders text-primary"></i> Payout Multiplier &amp; Limit Configuration
            </h6>
          </div>
          <div className="card-custom-body">
            <form onSubmit={saveSettings}>
              <div className="row g-3">
                {[
                  ['andar_multiplier', 'Andar Odds (x)'],
                  ['bahar_multiplier', 'Bahar Odds (x)'],
                  ['andar_bahar_min_bet', 'Min Bet (₹)'],
                  ['andar_bahar_max_bet', 'Max Bet (₹)'],
                  ['andar_bahar_range_1_5', 'Range 1–5 Cards (x)'],
                  ['andar_bahar_range_6_10', 'Range 6–10 Cards (x)'],
                  ['andar_bahar_range_11_15', 'Range 11–15 Cards (x)'],
                  ['andar_bahar_range_16_25', 'Range 16–25 Cards (x)'],
                  ['andar_bahar_range_26_plus', 'Range 26+ Cards (x)'],
                ].map(([k, lbl]) => (
                  <div key={k} className="col-6 col-md-4 col-lg-2">
                    <label className="form-label small fw-bold text-muted">{lbl}</label>
                    <input
                      type="number"
                      step="any"
                      className="form-control font-monospace fw-bold"
                      value={form[k] ?? ''}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 text-end">
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
                  <i className="fa-solid fa-floppy-disk me-1"></i> Save Multipliers &amp; Limits
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Row 3: Split 6/6 Active Bets + Recent Rounds */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Active Bets ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Player</th>
                    <th>Side / Type</th>
                    <th>Stake</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.active_bets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">
                        No active bets right now.
                      </td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold">{b.user?.name || 'User'}</td>
                        <td className="text-uppercase font-monospace">
                          {b.betSelection} ({b.betType})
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
                <i className="fa-solid fa-clock-rotate-left text-info"></i> Recent Rounds History
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Round ID</th>
                    <th>Joker</th>
                    <th>Winner</th>
                    <th>Match Card</th>
                    <th>Dealt</th>
                    <th className="text-end">Mode</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_rounds || []).map((rd) => (
                    <tr key={rd._id}>
                      <td className="font-monospace fw-bold">#{rd.roundId}</td>
                      <td className="font-monospace">{formatCard(rd.jokerCard)}</td>
                      <td>
                        <span className={`badge text-uppercase ${rd.winningSide === 'andar' ? 'bg-danger' : 'bg-primary'}`}>
                          {rd.winningSide}
                        </span>
                      </td>
                      <td className="font-monospace">{formatCard(rd.winningCard)}</td>
                      <td className="font-monospace">{rd.totalCardsDealt}</td>
                      <td className="text-end">
                        <span className={`badge ${rd.isManual ? 'bg-danger-subtle text-danger' : 'bg-light text-dark border'}`}>
                          {rd.isManual ? 'Manual' : 'Auto'}
                        </span>
                      </td>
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

export function MinesAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [xray, setXray] = useState(null);
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jackpotOnly, setJackpotOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      status: statusFilter,
      page: String(page),
      ...(jackpotOnly && { jackpot: '1' }),
      ...(querySearch && { search: querySearch }),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/mines?${params.toString()}`);
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, [statusFilter, page, jackpotOnly, querySearch]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, [load]);

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/mines/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Mines 5x5 Live Control...
      </div>
    );
  }

  const k = data.kpis || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-bomb text-success me-2"></i> Mines 5x5 Live Control &amp; Risk Engine
          </h4>
          <small className="text-muted">Live 5x5 X-Ray grid inspector, forced bust/cashout, jackpot pool, and risk engine.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="mines"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/mines" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: 4 Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Active Sessions</div>
              <div className="stat-value font-monospace">{k.active_count || 0}</div>
              <small className="text-danger font-monospace">Liability: ₹{fmtMoney(k.active_liability)}</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
              <i className="fa-solid fa-bomb"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Wagered</div>
              <div className="stat-value font-monospace text-warning">₹{fmtMoney(k.total_wagered)}</div>
              <small className="text-muted">{k.total_games_count || 0} Total Games</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
              <i className="fa-solid fa-coins"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Casino Net Profit (GGR)</div>
              <div className={`stat-value font-monospace ${k.net_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                ₹{fmtMoney(k.net_profit)}
              </div>
              <span className="badge bg-info-subtle text-info">{k.house_margin || 0}% Margin</span>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(2,132,199,0.12)', color: '#0284c7' }}>
              <i className="fa-solid fa-chart-line"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Jackpot Pool</div>
              <div className="stat-value font-monospace text-primary">₹{fmtMoney(form?.mines_jackpot_pool)}</div>
              <small className="text-muted">{k.jackpot_hits_count || 0} Lifetime Hits</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(124,58,237,0.12)', color: '#7c3aed' }}>
              <i className="fa-solid fa-gem"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Settings Form + Live Active Sessions */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-sliders text-primary"></i> Risk Engine, Limits &amp; Jackpot
              </h6>
            </div>
            <div className="card-custom-body">
              {form && (
                <form onSubmit={saveSettings}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Control Mode</label>
                    <div className="row g-2">
                      {[
                        ['fair', 'Fair RNG', 'Pure crypto seed'],
                        ['house_trap', 'House Trap', 'Rigged house edge'],
                        ['step_limit', 'Step Limit', 'Blast at N step'],
                      ].map(([mKey, title, desc]) => (
                        <div key={mKey} className="col-4">
                          <label
                            className={`d-block p-2 rounded-3 border text-center cursor-pointer ${
                              form.mines_control_mode === mKey ? 'border-primary bg-primary bg-opacity-10 fw-bold' : 'bg-light'
                            }`}
                          >
                            <input
                              type="radio"
                              name="mines_control_mode"
                              className="form-check-input me-1"
                              checked={form.mines_control_mode === mKey}
                              onChange={() => setForm({ ...form, mines_control_mode: mKey })}
                            />
                            <span className="small d-block">{title}</span>
                            <small className="text-muted" style={{ fontSize: '0.68rem' }}>{desc}</small>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">Rigged Rate (%)</label>
                      <input type="number" step="0.5" className="form-control font-monospace fw-bold" value={form.mines_rigged_rate ?? 78} onChange={(e) => setForm({ ...form, mines_rigged_rate: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">Force Blast Step</label>
                      <input type="number" min="0" className="form-control font-monospace fw-bold" value={form.mines_force_blast_step ?? 0} onChange={(e) => setForm({ ...form, mines_force_blast_step: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">Max Win Mult (x)</label>
                      <input type="number" step="any" min="0" className="form-control font-monospace fw-bold" value={form.mines_max_win_multiplier ?? 0} onChange={(e) => setForm({ ...form, mines_max_win_multiplier: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">House Edge (%)</label>
                      <input type="number" step="0.1" className="form-control font-monospace fw-bold" value={form.mines_house_edge ?? 3} onChange={(e) => setForm({ ...form, mines_house_edge: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">Min Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.mines_min_bet ?? 1} onChange={(e) => setForm({ ...form, mines_min_bet: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-4">
                      <label className="form-label small fw-bold text-muted">Max Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.mines_max_bet ?? 25000} onChange={(e) => setForm({ ...form, mines_max_bet: e.target.value })} />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-bold text-muted">Jackpot Pool (₹)</label>
                      <input type="number" step="0.01" className="form-control font-monospace fw-bold" value={form.mines_jackpot_pool ?? 1417.61} onChange={(e) => setForm({ ...form, mines_jackpot_pool: e.target.value })} />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-bold text-muted">Jackpot Min Bet (₹)</label>
                      <input type="number" step="1" className="form-control font-monospace fw-bold" value={form.mines_jackpot_min_bet ?? 10} onChange={(e) => setForm({ ...form, mines_jackpot_min_bet: e.target.value })} />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary w-100 rounded-pill fw-bold">
                    <i className="fa-solid fa-floppy-disk me-1"></i> Save Mines Settings
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-eye text-info"></i> Live Active Sessions ({data.active_games.length})
              </h6>
            </div>
            <div className="card-custom-body" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              {data.active_games.length === 0 ? (
                <div className="text-center py-5 text-muted small">No active Mines sessions in progress.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {data.active_games.map((g) => (
                    <div key={g.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <div>
                        <div className="fw-bold text-dark">
                          {g.player} <small className="text-muted font-monospace">({g.phone})</small>
                        </div>
                        <div className="small font-monospace text-muted">
                          #{g.game_id} &bull; ₹{fmtMoney(g.bet_amount)} ({g.mines_count} Mines) &bull; Step {g.current_step} &bull;{' '}
                          <strong className="text-success">{g.current_multiplier}x</strong>
                        </div>
                      </div>
                      <div className="d-flex gap-1">
                        <button type="button" onClick={() => setXray(g)} className="btn btn-sm btn-info text-white rounded-pill px-2 fw-bold">
                          <i className="fa-solid fa-border-all me-1"></i> X-Ray
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await adminFetch(`/api/admin/mines/force-cashout/${g.id}`, { method: 'POST' });
                            setMsg({ type: r.ok ? 'success' : 'error', text: r.data.message });
                            load();
                          }}
                          className="btn btn-sm btn-success rounded-pill px-2 fw-bold"
                        >
                          Cashout
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await adminFetch(`/api/admin/mines/force-bust/${g.id}`, { method: 'POST' });
                            setMsg({ type: r.ok ? 'success' : 'error', text: r.data.message });
                            load();
                          }}
                          className="btn btn-sm btn-danger rounded-pill px-2 fw-bold"
                        >
                          Bust
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: History & Bet Log Table */}
      <div className="card-custom">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-clock-rotate-left text-primary"></i> Mines Games History &amp; Bet Log
          </h6>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="d-flex flex-wrap align-items-center gap-2"
          >
            <div className="form-check form-switch mb-0">
              <input className="form-check-input" type="checkbox" id="minesJackpotFilter" checked={jackpotOnly} onChange={(e) => { setJackpotOnly(e.target.checked); setPage(1); }} />
              <label className="form-check-label small fw-bold" htmlFor="minesJackpotFilter">Jackpot Only</label>
            </div>
            <select className="form-select form-select-sm" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">All Status</option>
              <option value="cashed_out">Cashed Out</option>
              <option value="exploded">Exploded</option>
            </select>
            <div className="input-group input-group-sm" style={{ width: '210px' }}>
              <input type="text" className="form-control" placeholder="Search player, game ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-magnifying-glass"></i>
              </button>
            </div>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Game ID</th>
                <th>Player</th>
                <th>Stake / Mines</th>
                <th>Steps</th>
                <th>Mult</th>
                <th>Payout</th>
                <th>Jackpot</th>
                <th>Status</th>
                <th className="text-end">X-Ray</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_games || []).length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-muted">
                    No Mines history matching criteria.
                  </td>
                </tr>
              ) : (
                data.recent_games.map((g) => (
                  <tr key={g.id}>
                    <td className="font-monospace fw-bold">#{g.game_id}</td>
                    <td>
                      <div className="fw-bold">{g.player}</div>
                      <small className="text-muted font-monospace">{g.phone}</small>
                    </td>
                    <td className="font-monospace">₹{fmtMoney(g.bet_amount)} ({g.mines_count}M)</td>
                    <td className="font-monospace">{g.current_step}</td>
                    <td className="font-monospace fw-bold text-info">{g.current_multiplier}x</td>
                    <td className="font-monospace fw-bold text-success">
                      {g.win_amount > 0 ? `+₹${fmtMoney(g.win_amount)}` : '₹0.00'}
                    </td>
                    <td>
                      {g.is_jackpot_win ? (
                        <span className="badge bg-warning text-dark">🎁 +₹{fmtMoney(g.jackpot_win_amount)}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <span className={`badge rounded-pill text-uppercase ${g.status === 'cashed_out' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                        {g.status}
                      </span>
                    </td>
                    <td className="text-end">
                      <button type="button" onClick={() => setXray(g)} className="btn btn-sm btn-outline-info rounded-pill px-2">
                        <i className="fa-solid fa-eye"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-top bg-light">
          <BootstrapPagination pagination={data.pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>

      {/* X-Ray 5x5 Bootstrap Modal */}
      <BsModal
        open={Boolean(xray)}
        title={`5x5 X-Ray Grid: ${xray?.player || ''} (#${xray?.game_id || ''})`}
        iconClass="fa-solid fa-border-all text-info"
        headerClass="bg-dark text-white"
        onClose={() => setXray(null)}
      >
        {xray && (
          <div>
            <div className="alert alert-light border small d-flex justify-content-between mb-3">
              <span>Bet: <strong>₹{fmtMoney(xray.bet_amount)}</strong> ({xray.mines_count} Mines)</span>
              <span>Step {xray.current_step} &bull; <strong>{xray.current_multiplier}x</strong></span>
            </div>
            <div className="d-grid gap-2 mx-auto" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', maxWidth: '320px' }}>
              {Array.from({ length: 25 }, (_, i) => {
                const isMine = (xray.mine_positions || []).includes(i);
                const isOpen = (xray.opened_tiles || []).includes(i);
                const isJackpot = xray.jackpot_position === i;
                let tileIcon = i + 1;
                let bg = '#f1f5f9';
                let color = '#64748b';
                if (isMine && isOpen) {
                  tileIcon = '💥';
                  bg = '#dc2626';
                  color = '#fff';
                } else if (isMine) {
                  tileIcon = '💣';
                  bg = '#f43f5e';
                  color = '#fff';
                } else if (isOpen) {
                  tileIcon = '🪙';
                  bg = '#10b981';
                  color = '#fff';
                } else if (isJackpot) {
                  tileIcon = '🎁';
                  bg = '#f59e0b';
                  color = '#000';
                }
                return (
                  <div
                    key={i}
                    className="rounded-3 d-flex align-items-center justify-content-center fw-bold shadow-xs"
                    style={{ aspectRatio: '1', background: bg, color, fontSize: '0.95rem' }}
                  >
                    {tileIcon}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </BsModal>
    </div>
  );
}

export function VortexAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      status: statusFilter,
      page: String(page),
      ...(querySearch && { search: querySearch }),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/vortex?${params.toString()}`);
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, [statusFilter, page, querySearch]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 2500);
    return () => clearInterval(timer);
  }, [load]);

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/vortex/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Vortex Wheel Control...
      </div>
    );
  }

  const k = data.kpis || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-arrows-spin text-info me-2"></i> Vortex Concentric Wheel Control
          </h4>
          <small className="text-muted">Live 3-ring risk engine, rigged slider, forced cashout/bust, and audit history.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="vortex"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/vortex" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: 4 KPI Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Active Sessions</div>
              <div className="stat-value font-monospace">{k.active_count || 0}</div>
              <small className="text-danger font-monospace">Liability: ₹{fmtMoney(k.active_liability)}</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(6,182,212,0.12)', color: '#06b6d4' }}>
              <i className="fa-solid fa-arrows-spin"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Wagered</div>
              <div className="stat-value font-monospace text-warning">₹{fmtMoney(k.total_wagered)}</div>
              <small className="text-muted">{k.total_games_count || 0} Total Games</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
              <i className="fa-solid fa-coins"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Casino Net Profit (GGR)</div>
              <div className={`stat-value font-monospace ${k.net_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                ₹{fmtMoney(k.net_profit)}
              </div>
              <span className="badge bg-info-subtle text-info">{k.house_margin || 0}% Margin</span>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
              <i className="fa-solid fa-chart-line"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Paid Out</div>
              <div className="stat-value font-monospace text-success">₹{fmtMoney(k.total_paid_out)}</div>
              <small className="text-muted">{k.cashed_out_count || 0} Won / {k.busted_count || 0} Busted</small>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(2,132,199,0.12)', color: '#0284c7' }}>
              <i className="fa-solid fa-trophy"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Risk Control + Wheel Architecture Card */}
      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-shield-halved text-primary"></i> Risk &amp; House Control
              </h6>
            </div>
            <div className="card-custom-body">
              {form && (
                <form onSubmit={saveSettings}>
                  <div className="row g-2 mb-3">
                    {[
                      ['fair', 'Fair RNG Mode', 'Standard weighted sectors'],
                      ['house_trap', 'House Trap Mode', 'Dynamic risk intervention'],
                    ].map(([mKey, lbl, sub]) => (
                      <div key={mKey} className="col-6">
                        <label
                          className={`d-block p-2 rounded-3 border text-center cursor-pointer ${
                            form.vortex_control_mode === mKey ? 'border-primary bg-primary bg-opacity-10 fw-bold' : 'bg-light'
                          }`}
                        >
                          <input
                            type="radio"
                            name="vortex_control_mode"
                            className="form-check-input me-1"
                            checked={form.vortex_control_mode === mKey}
                            onChange={() => setForm({ ...form, vortex_control_mode: mKey })}
                          />
                          <span className="small">{lbl}</span>
                          <div className="text-muted" style={{ fontSize: '0.68rem' }}>{sub}</div>
                        </label>
                      </div>
                    ))}
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted d-flex justify-content-between">
                      <span>Rigged House Rate</span>
                      <span className="font-monospace text-danger fw-bold">{form.vortex_rigged_rate ?? 78}%</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      className="form-range"
                      value={form.vortex_rigged_rate ?? 78}
                      onChange={(e) => setForm({ ...form, vortex_rigged_rate: e.target.value })}
                    />
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6 col-sm-3">
                      <label className="form-label small fw-bold text-muted">House Edge %</label>
                      <input type="number" step="0.1" className="form-control font-monospace fw-bold" value={form.vortex_house_edge ?? 3.5} onChange={(e) => setForm({ ...form, vortex_house_edge: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-3">
                      <label className="form-label small fw-bold text-muted">Max Cap (x)</label>
                      <input type="number" step="any" className="form-control font-monospace fw-bold" value={form.vortex_max_multiplier_cap ?? 0} onChange={(e) => setForm({ ...form, vortex_max_multiplier_cap: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-3">
                      <label className="form-label small fw-bold text-muted">Min Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.vortex_min_bet ?? 1} onChange={(e) => setForm({ ...form, vortex_min_bet: e.target.value })} />
                    </div>
                    <div className="col-6 col-sm-3">
                      <label className="form-label small fw-bold text-muted">Max Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.vortex_max_bet ?? 25000} onChange={(e) => setForm({ ...form, vortex_max_bet: e.target.value })} />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary w-100 rounded-pill fw-bold">
                    <i className="fa-solid fa-floppy-disk me-1"></i> Save Vortex Settings
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-bullseye text-warning"></i> Concentric Wheel Architecture
              </h6>
            </div>
            <div className="card-custom-body small">
              <div className="d-flex flex-column gap-2">
                <div className="p-3 rounded-3 border bg-info bg-opacity-10">
                  <div className="fw-bold text-primary">Ring 1: Water Ring (Outer Entry)</div>
                  <div className="text-muted">Multipliers 1.55x–10x, Level Up +7x / +3x advances to Earth Ring, BLAST busts.</div>
                </div>
                <div className="p-3 rounded-3 border bg-success bg-opacity-10">
                  <div className="fw-bold text-success">Ring 2: Earth Ring (Middle Tier)</div>
                  <div className="text-muted">Multipliers 2.5x–27.5x, Level Up +20.5x / +5x advances to Fire Ring.</div>
                </div>
                <div className="p-3 rounded-3 border bg-danger bg-opacity-10">
                  <div className="fw-bold text-danger">Ring 3: Fire Ring (Inner Jackpot)</div>
                  <div className="text-muted">High-reward 3.9x–200x sectors &amp; +50x Bonus sector. Players can Part Cashout 50%.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Live Active Sessions */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-bolt text-info"></i> Live Active Player Sessions ({data.active_games.length})
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Player</th>
                <th>Ring Tier</th>
                <th>Bet / Mult</th>
                <th>Current Payout</th>
                <th>Part Cashout</th>
                <th>Spins</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.active_games.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-4 text-muted">
                    No active Vortex sessions right now.
                  </td>
                </tr>
              ) : (
                data.active_games.map((g) => (
                  <tr key={g.id}>
                    <td className="fw-bold">
                      {g.player} <small className="text-muted">({g.phone})</small>
                    </td>
                    <td>
                      <span className="badge bg-info-subtle text-info">Ring {g.current_ring}</span>
                    </td>
                    <td className="font-monospace">
                      ₹{fmtMoney(g.bet_amount)} &bull; <strong className="text-primary">{g.current_multiplier}x</strong>
                    </td>
                    <td className="font-monospace text-success fw-bold">
                      ₹{fmtMoney(Number(g.bet_amount) * Number(g.current_multiplier))}
                    </td>
                    <td className="font-monospace">₹{fmtMoney(g.part_cashout_amount || 0)}</td>
                    <td className="font-monospace">{g.spin_count || 0}</td>
                    <td className="text-end text-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await adminFetch(`/api/admin/vortex/force-bust/${g.id}`, { method: 'POST' });
                          setMsg({ type: r.ok ? 'success' : 'error', text: r.data.message });
                          load();
                        }}
                        className="btn btn-sm btn-danger rounded-pill px-2 fw-bold me-1"
                      >
                        Force Bust
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await adminFetch(`/api/admin/vortex/force-cashout/${g.id}`, { method: 'POST' });
                          setMsg({ type: r.ok ? 'success' : 'error', text: r.data.message });
                          load();
                        }}
                        className="btn btn-sm btn-success rounded-pill px-2 fw-bold"
                      >
                        Force Cashout
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 4: History & Audit Log */}
      <div className="card-custom">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-clock-rotate-left text-primary"></i> Vortex History &amp; Audit Log
          </h6>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuerySearch(search);
            }}
            className="d-flex gap-2"
          >
            <select className="form-select form-select-sm" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="all">All Status</option>
              <option value="cashed_out">Cashed Out</option>
              <option value="busted">Busted</option>
            </select>
            <div className="input-group input-group-sm" style={{ width: '210px' }}>
              <input type="text" className="form-control" placeholder="Search player, game ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <i className="fa-solid fa-magnifying-glass"></i>
              </button>
            </div>
          </form>
        </div>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Game ID</th>
                <th>Player</th>
                <th>Stake</th>
                <th>Ring / Mult</th>
                <th>Part Cashout</th>
                <th>Total Payout</th>
                <th>Spins</th>
                <th>Status</th>
                <th className="text-end">Updated</th>
              </tr>
            </thead>
            <tbody>
              {(data.recent_games || []).length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-4 text-muted">
                    No Vortex history found.
                  </td>
                </tr>
              ) : (
                data.recent_games.map((g) => (
                  <tr key={g.id}>
                    <td className="font-monospace fw-bold">#{g.game_id}</td>
                    <td>{g.player} ({g.phone})</td>
                    <td className="font-monospace text-warning fw-bold">₹{fmtMoney(g.bet_amount)}</td>
                    <td className="font-monospace">Ring {g.current_ring} • {g.current_multiplier}x</td>
                    <td className="font-monospace">₹{fmtMoney(g.part_cashout_amount || 0)}</td>
                    <td className="font-monospace text-success fw-bold">
                      {g.win_amount > 0 ? `+₹${fmtMoney(g.win_amount)}` : '₹0.00'}
                    </td>
                    <td className="font-monospace">{g.spin_count || 0}</td>
                    <td>
                      <span className={`badge rounded-pill text-uppercase ${g.status === 'cashed_out' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                        {g.status}
                      </span>
                    </td>
                    <td className="text-end text-muted font-monospace">{fmtIst(g.updated_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-top bg-light">
          <BootstrapPagination pagination={data.pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>
    </div>
  );
}
