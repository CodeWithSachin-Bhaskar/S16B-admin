import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlashAlert, fmtMoney, GameStatusToggle } from '../components/AdminUI';
import { adminFetch } from '../utils/api';

const RED_NUMS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function renderCardsStr(cards) {
  if (!Array.isArray(cards) || cards.length === 0) return '—';
  const sMap = { H: '♥', D: '♦', C: '♣', S: '♠' };
  return cards.map((c) => `${c.rank || c.label || ''}${sMap[c.suit] || c.suit || ''}`).join(' ');
}

export function TeenPattiAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/teen-patti');
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load]);

  const setWinner = async (winner) => {
    const { ok, data: res } = await adminFetch('/api/admin/teen-patti/set-winner', {
      method: 'POST',
      body: JSON.stringify({ winner }),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const clearManual = async () => {
    const { ok, data: res } = await adminFetch('/api/admin/teen-patti/clear-manual', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/teen-patti/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading 20-20 Teen Patti Control...
      </div>
    );
  }

  const r = data.round || {};
  const exp = data.exposure || {};
  const st = data.settings || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-heart text-danger me-2"></i> 20-20 Teen Patti Control
          </h4>
          <small className="text-muted">Live 3-card hand override, Pair Plus exposure liability, and table limits.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="teen_patti"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/teen-patti" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: Control + Real-Time Liability Exposure */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-crosshairs text-danger"></i> Round #{r.roundId}
              </h6>
              <span className={`badge rounded-pill ${data.is_locked ? 'bg-danger' : 'bg-success'}`}>
                {data.is_locked ? 'Dealing / Locked' : 'Betting Open'}
              </span>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-4">
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TIMER</div>
                    <div className="fs-4 fw-bold font-monospace text-danger">{data.remaining_seconds}s</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>MODE</div>
                    <div className="fw-bold small text-uppercase mt-1">{st.teen_patti_control_mode}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>LOCKED WINNER</div>
                    <div className="fw-bold text-danger text-uppercase mt-1">{st.teen_patti_manual_winner || 'Auto'}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>ACTIVE BETS</div>
                    <div className="fs-4 fw-bold font-monospace">{exp.total_bets_count || 0}</div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={() => setWinner('player_a')} className="btn btn-primary rounded-pill px-4 fw-bold flex-grow-1">
                  FORCE PLAYER A
                </button>
                <button type="button" onClick={() => setWinner('tie')} className="btn btn-success rounded-pill px-4 fw-bold flex-grow-1">
                  FORCE TIE
                </button>
                <button type="button" onClick={() => setWinner('player_b')} className="btn btn-danger rounded-pill px-4 fw-bold flex-grow-1">
                  FORCE PLAYER B
                </button>
                <button type="button" onClick={clearManual} className="btn btn-outline-secondary rounded-pill px-3 fw-bold">
                  Clear Override
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-shield-halved text-primary"></i> House Liability Exposure
              </h6>
              <span className="badge bg-dark rounded-pill">Pool: ₹{fmtMoney(exp.total_wagered)}</span>
            </div>
            <div className="card-custom-body small">
              <div className="row row-cols-5 g-1 text-center mb-3">
                {[
                  ['Pl A', exp.bet_a],
                  ['Pl B', exp.bet_b],
                  ['Tie', exp.bet_tie],
                  ['Pair A', exp.bet_ppa],
                  ['Pair B', exp.bet_ppb],
                ].map(([lbl, val]) => (
                  <div key={lbl} className="col">
                    <div className="p-2 rounded border bg-light">
                      <div className="text-muted fw-bold" style={{ fontSize: '0.65rem' }}>{lbl}</div>
                      <div className="fw-bold font-monospace" style={{ fontSize: '0.72rem' }}>₹{fmtMoney(val, 0)}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="d-flex flex-column gap-1 mb-3 font-monospace">
                <div className="d-flex justify-content-between p-2 rounded border bg-light">
                  <span>If Player A Wins (Payout ₹{fmtMoney(exp.payout_if_a)}):</span>
                  <strong className={exp.net_if_a >= 0 ? 'text-success' : 'text-danger'}>Net ₹{fmtMoney(exp.net_if_a)}</strong>
                </div>
                <div className="d-flex justify-content-between p-2 rounded border bg-light">
                  <span>If Player B Wins (Payout ₹{fmtMoney(exp.payout_if_b)}):</span>
                  <strong className={exp.net_if_b >= 0 ? 'text-success' : 'text-danger'}>Net ₹{fmtMoney(exp.net_if_b)}</strong>
                </div>
                <div className="d-flex justify-content-between p-2 rounded border bg-light">
                  <span>If Tie Wins (Payout ₹{fmtMoney(exp.payout_if_tie)}):</span>
                  <strong className={exp.net_if_tie >= 0 ? 'text-success' : 'text-danger'}>Net ₹{fmtMoney(exp.net_if_tie)}</strong>
                </div>
              </div>

              <div className="alert alert-success py-2 px-3 mb-0 fw-bold">
                <i className="fa-solid fa-robot me-1"></i> Safest Recommendation:{' '}
                <span className="text-uppercase">{exp.safest_winner || 'player_a'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Multipliers & Timing Configuration */}
      {form && (
        <div className="card-custom mb-4">
          <div className="card-custom-header">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-sliders text-primary"></i> Multipliers, Limits &amp; Protection Mode
            </h6>
          </div>
          <div className="card-custom-body">
            <form onSubmit={saveSettings}>
              <div className="row g-3">
                {[
                  ['teen_patti_min_bet', 'Min Bet (₹)'],
                  ['teen_patti_max_bet', 'Max Bet (₹)'],
                  ['teen_patti_odds_player', 'Player Odds (x)'],
                  ['teen_patti_odds_tie', 'Tie Odds (x)'],
                  ['teen_patti_round_duration', 'Round Secs'],
                ].map(([k, lbl]) => (
                  <div key={k} className="col-6 col-md-2">
                    <label className="form-label small fw-bold text-muted">{lbl}</label>
                    <input type="number" step="any" className="form-control font-monospace fw-bold" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  </div>
                ))}
                <div className="col-6 col-md-2">
                  <label className="form-label small fw-bold text-muted">Control Mode</label>
                  <select className="form-select fw-bold" value={form.teen_patti_control_mode ?? 'fair'} onChange={(e) => setForm({ ...form, teen_patti_control_mode: e.target.value })}>
                    <option value="fair">Fair RNG</option>
                    <option value="house_trap">House Trap</option>
                    <option value="manual_override">Manual Override</option>
                  </select>
                </div>
              </div>
              <div className="mt-3 text-end">
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
                  <i className="fa-solid fa-floppy-disk me-1"></i> Save Teen Patti Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Row 3: Live Bets + Recent Completed Rounds */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Live Active Bets ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Player</th>
                    <th>Bet Type</th>
                    <th>Stake</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.active_bets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">No bets placed yet.</td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold">{b.user?.name || 'User'}</td>
                        <td className="text-uppercase font-monospace">{b.betType}</td>
                        <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.betAmount)}</td>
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
                <i className="fa-solid fa-clock-rotate-left text-info"></i> Recent Completed Rounds
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Round</th>
                    <th>Player A</th>
                    <th>Player B</th>
                    <th>Rank Title</th>
                    <th className="text-end">Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_rounds || []).map((rd) => (
                    <tr key={rd._id}>
                      <td className="font-monospace fw-bold">#{rd.roundId}</td>
                      <td className="font-monospace">{renderCardsStr(rd.playerACards)}</td>
                      <td className="font-monospace">{renderCardsStr(rd.playerBCards)}</td>
                      <td>{rd.winningRankTitle || '-'}</td>
                      <td className="text-end">
                        <span className="badge bg-primary text-uppercase">{rd.winner}</span>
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

export function DragonTigerAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/dragon-tiger');
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load]);

  const setWinner = async (winner) => {
    const { ok, data: res } = await adminFetch('/api/admin/dragon-tiger/set-winner', {
      method: 'POST',
      body: JSON.stringify({ winner }),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const clearManual = async () => {
    const { ok, data: res } = await adminFetch('/api/admin/dragon-tiger/clear-manual', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/dragon-tiger/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Dragon Tiger Control...
      </div>
    );
  }

  const r = data.round || {};
  const exp = data.exposure || {};
  const st = data.settings || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-dragon text-danger me-2"></i> Dragon Tiger Live Control
          </h4>
          <small className="text-muted">Live outcome targeting, suited-tie exposure liability, and margin analytics.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="dragon_tiger"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/dragon-tiger" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: Target Override + Exposure */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-crosshairs text-danger"></i> Round #{r.roundId}
              </h6>
              <span className={`badge rounded-pill ${data.is_locked ? 'bg-danger' : 'bg-success'}`}>
                {data.is_locked ? 'Locked' : 'Betting Open'}
              </span>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-4">
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TIMER</div>
                    <div className="fs-4 fw-bold font-monospace text-danger">{data.remaining_seconds}s</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>MODE</div>
                    <div className="fw-bold small text-uppercase mt-1">{st.dragon_tiger_control_mode}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>MANUAL LOCK</div>
                    <div className="fw-bold text-danger text-uppercase mt-1">{st.dragon_tiger_manual_winner || 'Auto'}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>VOLUME</div>
                    <div className="fs-5 fw-bold font-monospace text-warning">₹{fmtMoney(exp.total_volume, 0)}</div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={() => setWinner('dragon')} className="btn btn-danger rounded-pill px-3 fw-bold flex-grow-1">
                  FORCE DRAGON
                </button>
                <button type="button" onClick={() => setWinner('tiger')} className="btn btn-primary rounded-pill px-3 fw-bold flex-grow-1">
                  FORCE TIGER
                </button>
                <button type="button" onClick={() => setWinner('tie')} className="btn btn-success rounded-pill px-3 fw-bold flex-grow-1">
                  FORCE TIE
                </button>
                <button type="button" onClick={() => setWinner('suited_tie')} className="btn btn-warning rounded-pill px-3 fw-bold text-dark flex-grow-1">
                  SUITED TIE
                </button>
                <button type="button" onClick={clearManual} className="btn btn-outline-secondary rounded-pill px-3 fw-bold">
                  Clear Override
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-scale-balanced text-primary"></i> Financial Exposure &amp; Payouts
              </h6>
            </div>
            <div className="card-custom-body small font-monospace">
              <div className="d-flex justify-content-between p-2 rounded border bg-light mb-2">
                <span>Dragon (Vol ₹{fmtMoney(exp.dragon_volume, 0)} &bull; Pay ₹{fmtMoney(exp.dragon_payout_liability, 0)}):</span>
                <strong className={exp.dragon_profit >= 0 ? 'text-success' : 'text-danger'}>₹{fmtMoney(exp.dragon_profit)}</strong>
              </div>
              <div className="d-flex justify-content-between p-2 rounded border bg-light mb-2">
                <span>Tiger (Vol ₹{fmtMoney(exp.tiger_volume, 0)} &bull; Pay ₹{fmtMoney(exp.tiger_payout_liability, 0)}):</span>
                <strong className={exp.tiger_profit >= 0 ? 'text-success' : 'text-danger'}>₹{fmtMoney(exp.tiger_profit)}</strong>
              </div>
              <div className="d-flex justify-content-between p-2 rounded border bg-light mb-2">
                <span>Tie + Suited (Vol ₹{fmtMoney((exp.tie_volume || 0) + (exp.suited_tie_volume || 0), 0)}):</span>
                <strong className={exp.tie_profit >= 0 ? 'text-success' : 'text-danger'}>₹{fmtMoney(exp.tie_profit)}</strong>
              </div>
              <div className="d-flex justify-content-between p-2 rounded border bg-light mb-3">
                <span>Side Bets Volume:</span>
                <strong>₹{fmtMoney(exp.side_volume)}</strong>
              </div>
              <div className="alert alert-success py-2 px-3 mb-0 fw-bold font-sans">
                <i className="fa-solid fa-robot me-1"></i> Recommended Winner:{' '}
                <span className="text-uppercase">{exp.recommended_winner || 'dragon'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Settings */}
      {form && (
        <div className="card-custom mb-4">
          <div className="card-custom-header">
            <h6 className="card-custom-title mb-0">
              <i className="fa-solid fa-sliders text-primary"></i> Betting Limits, Odds &amp; Algorithm Mode
            </h6>
          </div>
          <div className="card-custom-body">
            <form onSubmit={saveSettings}>
              <div className="row g-3">
                {[
                  ['dragon_tiger_min_bet', 'Min Bet (₹)'],
                  ['dragon_tiger_max_bet', 'Max Bet (₹)'],
                  ['dragon_tiger_odds_main', 'Main Odds (x)'],
                  ['dragon_tiger_odds_tie', 'Tie Odds (x)'],
                  ['dragon_tiger_odds_suited_tie', 'Suited Tie (x)'],
                  ['dragon_tiger_round_duration', 'Round Secs'],
                ].map(([k, lbl]) => (
                  <div key={k} className="col-6 col-md-2 col-lg">
                    <label className="form-label small fw-bold text-muted">{lbl}</label>
                    <input type="number" step="any" className="form-control font-monospace fw-bold" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  </div>
                ))}
                <div className="col-12 col-md-3">
                  <label className="form-label small fw-bold text-muted">Algorithm Mode</label>
                  <select className="form-select fw-bold" value={form.dragon_tiger_control_mode ?? 'fair'} onChange={(e) => setForm({ ...form, dragon_tiger_control_mode: e.target.value })}>
                    <option value="fair">Fair RNG</option>
                    <option value="least_liability">Least Liability</option>
                    <option value="house_trap">House Trap</option>
                    <option value="manual_override">Manual Override</option>
                  </select>
                </div>
              </div>
              <div className="mt-3 text-end">
                <button type="submit" className="btn btn-primary rounded-pill px-4 fw-bold">
                  <i className="fa-solid fa-floppy-disk me-1"></i> Save Dragon Tiger Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Row 3: Live Bets + Recent Completed Rounds */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Current Round Bets ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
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
                      <td colSpan={4} className="text-center py-4 text-muted">No bets placed yet.</td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold">{b.user?.name || 'User'}</td>
                        <td className="text-uppercase font-monospace">{b.betType}</td>
                        <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.betAmount)}</td>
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
                <i className="fa-solid fa-clock-rotate-left text-info"></i> Recent Completed Rounds
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '340px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Round</th>
                    <th>Dragon / Tiger</th>
                    <th>Winner</th>
                    <th>Pool / Payout</th>
                    <th className="text-end">House Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_rounds || []).map((rd) => {
                    const margin = Number(rd.totalBetAmount || 0) - Number(rd.totalPayoutAmount || 0);
                    return (
                      <tr key={rd._id}>
                        <td className="font-monospace fw-bold">#{rd.roundId}</td>
                        <td className="font-monospace">
                          {renderCardsStr([rd.dragonCard])} vs {renderCardsStr([rd.tigerCard])}
                        </td>
                        <td>
                          <span className="badge bg-dark text-uppercase">{rd.winner}</span>
                        </td>
                        <td className="font-monospace">
                          ₹{fmtMoney(rd.totalBetAmount, 0)} / ₹{fmtMoney(rd.totalPayoutAmount, 0)}
                        </td>
                        <td className={`text-end font-monospace fw-bold ${margin >= 0 ? 'text-success' : 'text-danger'}`}>
                          ₹{fmtMoney(margin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RouletteAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const { ok, data: res } = await adminFetch('/api/admin/roulette');
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load]);

  const setManualNumber = async (num) => {
    const { ok, data: res } = await adminFetch('/api/admin/roulette/set-number', {
      method: 'POST',
      body: JSON.stringify({ manual_number: num }),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const clearManual = async () => {
    const { ok, data: res } = await adminFetch('/api/admin/roulette/clear-manual', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/roulette/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading European Roulette Control...
      </div>
    );
  }

  const r = data.round || {};
  const st = data.settings || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-dharmachakra text-warning me-2"></i> European Roulette 36x Control
          </h4>
          <small className="text-muted">1-click wheel number lock (0–36), probability weights, and payout multipliers.</small>
        </div>
        <GameStatusToggle
          gameKey="roulette"
          isActive={Boolean(data.is_active)}
          onToggled={({ ok, data: res }) => {
            setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
            if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
            load();
          }}
        />
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: Number Grid + Global Parameters */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-crosshairs text-danger"></i> Round #{r.roundId}
              </h6>
              <button type="button" onClick={clearManual} className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold">
                Clear Override (Auto)
              </button>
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
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TOTAL POOL</div>
                    <div className="fs-5 fw-bold font-monospace text-warning">₹{fmtMoney(data.total_pool, 0)}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>ACTIVE BETS</div>
                    <div className="fs-4 fw-bold font-monospace">{data.active_bets.length}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>MODE</div>
                    <div className="fw-bold small text-uppercase mt-1">{st.roulette_control_mode}</div>
                  </div>
                </div>
              </div>

              {st.roulette_manual_number !== null && st.roulette_manual_number !== undefined && (
                <div className="alert alert-warning py-2 px-3 small fw-bold mb-3">
                  <i className="fa-solid fa-lock me-1"></i> Forced Target Active: Number <strong>#{st.roulette_manual_number}</strong>
                </div>
              )}

              <div className="p-3 rounded-4" style={{ background: '#0b1329' }}>
                <div className="small text-white-50 fw-bold mb-2">1-Click Number Override (0–36):</div>
                <div className="d-grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(42px, 1fr))' }}>
                  {Array.from({ length: 37 }, (_, n) => {
                    const bg = n === 0 ? '#16a34a' : RED_NUMS.has(n) ? '#dc2626' : '#1e293b';
                    const isLocked = st.roulette_manual_number === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setManualNumber(n)}
                        className={`btn btn-sm font-monospace fw-bold text-white ${isLocked ? 'border-warning border-3' : 'border-secondary'}`}
                        style={{ background: bg, boxShadow: isLocked ? '0 0 0 2px #facc15' : undefined }}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-sliders text-primary"></i> Roulette Global Parameters
              </h6>
            </div>
            <div className="card-custom-body">
              {form && (
                <form onSubmit={saveSettings}>
                  <div className="row g-2 mb-3">
                    <div className="col-12">
                      <label className="form-label small fw-bold text-muted">Control Mode</label>
                      <select className="form-select fw-bold" value={form.roulette_control_mode ?? 'fair'} onChange={(e) => setForm({ ...form, roulette_control_mode: e.target.value })}>
                        <option value="fair">Fair Weighted RNG</option>
                        <option value="admin_profit">House Profit Engine</option>
                        <option value="manual">Manual Lock</option>
                      </select>
                    </div>
                    {[
                      ['roulette_red_multiplier', 'Red Mult (x)'],
                      ['roulette_black_multiplier', 'Black Mult (x)'],
                      ['roulette_red_weight', 'Red Weight'],
                      ['roulette_black_weight', 'Black Weight'],
                      ['roulette_green_weight', 'Green Weight'],
                      ['roulette_round_duration', 'Round Secs'],
                      ['roulette_min_bet', 'Min Bet (₹)'],
                      ['roulette_max_bet', 'Max Bet (₹)'],
                    ].map(([k, lbl]) => (
                      <div key={k} className="col-6">
                        <label className="form-label small fw-bold text-muted mb-1">{lbl}</label>
                        <input type="number" step="any" className="form-control font-monospace fw-bold" value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                  <button type="submit" className="btn btn-primary w-100 rounded-pill fw-bold">
                    <i className="fa-solid fa-floppy-disk me-1"></i> Save Roulette Parameters
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Active Bets + Recent Rounds */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Active Bets ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '380px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Player</th>
                    <th>Bet</th>
                    <th>Stake</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.active_bets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">No bets placed in this round.</td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td className="fw-bold">{b.user?.name || 'User'}</td>
                        <td className="font-monospace text-uppercase">{b.betType}: {b.betValue}</td>
                        <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.betAmount)}</td>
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
                <i className="fa-solid fa-clock-rotate-left text-info"></i> Recent Completed Rounds
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '380px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Round ID</th>
                    <th>Winning #</th>
                    <th>Pool</th>
                    <th className="text-end">Payout</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_rounds || []).map((rd) => (
                    <tr key={rd._id}>
                      <td className="font-monospace fw-bold">#{rd.roundId}</td>
                      <td>
                        <span
                          className="badge font-monospace text-white"
                          style={{ background: rd.winningNumber === 0 ? '#16a34a' : RED_NUMS.has(rd.winningNumber) ? '#dc2626' : '#1e293b' }}
                        >
                          #{rd.winningNumber} ({rd.winningColor})
                        </span>
                      </td>
                      <td className="font-monospace text-warning">₹{fmtMoney(rd.totalBetAmount, 0)}</td>
                      <td className="text-end font-monospace text-success">₹{fmtMoney(rd.totalPayoutAmount, 0)}</td>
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

export function HorseRacingAdminPage({ onStatusesChange }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyWinner, setHistoryWinner] = useState('');
  const [msg, setMsg] = useState(null);
  const initRef = useRef(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (historySearch) params.set('history_search', historySearch);
    if (historyWinner) params.set('history_winner', historyWinner);
    const { ok, data: res } = await adminFetch(`/api/admin/horse-racing?${params.toString()}`);
    if (ok && res.success) {
      setData(res);
      if (!initRef.current && res.settings) {
        initRef.current = true;
        setForm({ ...res.settings });
      }
    }
  }, [historySearch, historyWinner]);

  useEffect(() => {
    load();
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load]);

  const forceWinner = async (horseId) => {
    const { ok, data: res } = await adminFetch('/api/admin/horse-racing/set-winner', {
      method: 'POST',
      body: JSON.stringify({ winner_horse_id: horseId }),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const clearManual = async () => {
    const { ok, data: res } = await adminFetch('/api/admin/horse-racing/clear-manual', { method: 'POST' });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    const { ok, data: res } = await adminFetch('/api/admin/horse-racing/settings', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
    load();
  };

  if (!data) {
    return (
      <div className="p-5 text-center text-muted">
        <i className="fa-solid fa-spinner fa-spin me-2"></i> Loading Horse Racing Derby Control...
      </div>
    );
  }

  const r = data.round || {};
  const st = data.settings || {};

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-horse-head text-warning me-2"></i> Horse Racing Derby Control
          </h4>
          <small className="text-muted">Live 6-gate runner liability breakdown, 1st place override, and race podium history.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="horse_racing"
            isActive={Boolean(data.is_active)}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
              load();
            }}
          />
          <Link to="/winners/horse-racing" className="btn btn-sm btn-warning rounded-pill px-3 fw-bold text-dark">
            <i className="fa-solid fa-trophy me-1"></i> Winner List
          </Link>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {/* Row 1: 6-Runner Control + Parameters */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-flag-checkered text-danger"></i> Race #{r.roundId}
              </h6>
              <button type="button" onClick={clearManual} className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold">
                Clear Override (Auto)
              </button>
            </div>
            <div className="card-custom-body">
              <div className="row g-2 text-center mb-3">
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>TIMER</div>
                    <div className="fs-4 fw-bold font-monospace text-danger">{data.remaining_seconds}s</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>RACE POOL</div>
                    <div className="fs-5 fw-bold font-monospace text-warning">₹{fmtMoney(data.total_pool, 0)}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>ACTIVE BETS</div>
                    <div className="fs-4 fw-bold font-monospace">{data.active_bets.length}</div>
                  </div>
                </div>
                <div className="col-3">
                  <div className="p-2 rounded-3 bg-light border">
                    <div className="text-muted fw-bold" style={{ fontSize: '0.68rem' }}>MODE</div>
                    <div className="fw-bold small text-uppercase mt-1">{st.horse_racing_control_mode}</div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-4" style={{ background: '#0b1329' }}>
                <div className="small text-white-50 fw-bold mb-2">1-Click Forced Winner (Gates 1–6):</div>
                <div className="row g-2">
                  {(r.horsesData || []).map((h) => {
                    const isLocked = st.horse_racing_manual_winner === h.id;
                    return (
                      <div key={h.id} className="col-sm-6 col-md-4">
                        <button
                          type="button"
                          onClick={() => forceWinner(h.id)}
                          className={`btn w-100 text-start p-2 rounded-3 ${
                            isLocked ? 'btn-warning text-dark border-white border-2' : 'btn-dark border-secondary'
                          }`}
                        >
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="badge" style={{ background: h.silk_color || '#0284c7' }}>Gate #{h.id}</span>
                            {isLocked ? <span className="badge bg-danger">LOCKED</span> : <span className="font-monospace small text-info">{h.win_odds}x</span>}
                          </div>
                          <div className="fw-bold small mt-1 text-truncate">{h.name}</div>
                          <div className="small opacity-75 text-truncate" style={{ fontSize: '0.7rem' }}>Jockey: {h.jockey}</div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-sliders text-primary"></i> Horse Racing Parameters
              </h6>
            </div>
            <div className="card-custom-body">
              {form && (
                <form onSubmit={saveSettings}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">Control Mode</label>
                    <select className="form-select fw-bold" value={form.horse_racing_control_mode ?? 'fair'} onChange={(e) => setForm({ ...form, horse_racing_control_mode: e.target.value })}>
                      <option value="fair">Fair RNG</option>
                      <option value="admin_profit">House Profit Engine</option>
                      <option value="manual">Manual Winner</option>
                    </select>
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-4">
                      <label className="form-label small fw-bold text-muted">Min Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.horse_racing_min_bet ?? 10} onChange={(e) => setForm({ ...form, horse_racing_min_bet: e.target.value })} />
                    </div>
                    <div className="col-4">
                      <label className="form-label small fw-bold text-muted">Max Bet (₹)</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.horse_racing_max_bet ?? 25000} onChange={(e) => setForm({ ...form, horse_racing_max_bet: e.target.value })} />
                    </div>
                    <div className="col-4">
                      <label className="form-label small fw-bold text-muted">Round Secs</label>
                      <input type="number" className="form-control font-monospace fw-bold" value={form.horse_racing_round_duration ?? 60} onChange={(e) => setForm({ ...form, horse_racing_round_duration: e.target.value })} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-100 rounded-pill fw-bold">
                    <i className="fa-solid fa-floppy-disk me-1"></i> Save Derby Settings
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Realtime House Liability Breakdown */}
      <div className="card-custom mb-4">
        <div className="card-custom-header">
          <h6 className="card-custom-title mb-0">
            <i className="fa-solid fa-table text-primary"></i> Realtime House Liability Breakdown (6 Runners)
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>Gate &amp; Runner</th>
                <th>Jockey</th>
                <th>Win / Place / Show Odds</th>
                <th>Bets Placed</th>
                <th>Total Wagered</th>
                <th>Projected Liability</th>
                <th>House P/L</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data.runner_liabilities || []).map((rl) => (
                <tr key={rl.horse_id}>
                  <td className="fw-bold">
                    <span className="badge me-2 text-white" style={{ background: rl.silk_color || '#0284c7' }}>#{rl.horse_id}</span>
                    {rl.horse_name}
                  </td>
                  <td className="text-muted">{rl.jockey}</td>
                  <td className="font-monospace">{rl.win_odds}x / {rl.place_odds}x / {rl.show_odds}x</td>
                  <td className="font-monospace">{rl.bets_count}</td>
                  <td className="font-monospace text-warning fw-bold">₹{fmtMoney(rl.wagered)}</td>
                  <td className="font-monospace text-danger fw-bold">₹{fmtMoney(rl.projected_liability)}</td>
                  <td className={`font-monospace fw-bold ${rl.house_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                    ₹{fmtMoney(rl.house_profit)}
                  </td>
                  <td className="text-end">
                    <button type="button" onClick={() => forceWinner(rl.horse_id)} className="btn btn-sm btn-outline-danger rounded-pill px-3 fw-bold">
                      Force 1st
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 3: Split 6/6 Current Wagers + Recent 50 Rounds */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-custom h-100 mb-0">
            <div className="card-custom-header">
              <h6 className="card-custom-title mb-0">
                <i className="fa-solid fa-receipt text-warning"></i> Current Round Wagers ({data.active_bets.length})
              </h6>
            </div>
            <div className="table-responsive" style={{ maxHeight: '360px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Player</th>
                    <th>Runner / Type</th>
                    <th>Stake</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.active_bets.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-4 text-muted">No wagers in current race yet.</td>
                    </tr>
                  ) : (
                    data.active_bets.map((b) => (
                      <tr key={b._id}>
                        <td>
                          {b.user?._id ? (
                            <Link to={`/ledger/${b.user._id}`} className="fw-bold text-dark text-decoration-none">{b.user.name}</Link>
                          ) : (
                            <span className="fw-bold">User</span>
                          )}
                        </td>
                        <td>{b.horseName} <span className="badge bg-light text-dark border text-uppercase">{b.betType}</span></td>
                        <td className="font-monospace text-warning fw-bold">₹{fmtMoney(b.betAmount)}</td>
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
                <i className="fa-solid fa-trophy text-warning"></i> Recent Completed Races (Last 50)
              </h6>
              <div className="d-flex gap-1">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  style={{ width: '110px' }}
                  placeholder="Round ID..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
                <select className="form-select form-select-sm" style={{ width: '110px' }} value={historyWinner} onChange={(e) => setHistoryWinner(e.target.value)}>
                  <option value="">All Gates</option>
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>Gate #{g}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="table-responsive" style={{ maxHeight: '360px', overflowY: 'auto' }}>
              <table className="table table-hover align-middle mb-0 small">
                <thead className="table-light text-muted sticky-top">
                  <tr>
                    <th>Race</th>
                    <th>Podium (1st / 2nd / 3rd)</th>
                    <th>Pool</th>
                    <th className="text-end">House P/L</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.recent_rounds || []).map((rd) => {
                    const podium = rd.finishOrder || [];
                    const margin = Number(rd.totalBetAmount || 0) - Number(rd.totalPayoutAmount || 0);
                    return (
                      <tr key={rd._id}>
                        <td className="font-monospace fw-bold">#{rd.roundId}</td>
                        <td className="font-monospace">
                          {podium.length > 0 ? (
                            <>
                              🥇#{podium[0]} {podium[1] ? `🥈#${podium[1]}` : ''} {podium[2] ? `🥉#${podium[2]}` : ''}
                            </>
                          ) : (
                            `🥇#${rd.winnerHorseId || '-'}`
                          )}
                        </td>
                        <td className="font-monospace text-warning">₹{fmtMoney(rd.totalBetAmount, 0)}</td>
                        <td className={`text-end font-monospace fw-bold ${margin >= 0 ? 'text-success' : 'text-danger'}`}>
                          ₹{fmtMoney(margin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CricketAdminPage({ onStatusesChange }) {
  const [matches, setMatches] = useState([]);
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    const { ok, data } = await adminFetch('/api/admin/sports/cricket');
    if (ok && data.success) {
      setMatches(data.matches || []);
      if (typeof data.is_active === 'boolean') setIsActive(data.is_active);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-baseball-bat-ball text-info me-2"></i> Cricket Sportsbook &amp; CricAPI Control
          </h4>
          <small className="text-muted">Live fixture sync, CricAPI latency test, and manual market settlement.</small>
        </div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <GameStatusToggle
            gameKey="cricket"
            isActive={isActive}
            onToggled={({ ok, data: res }) => {
              setMsg({ type: ok && res.success ? 'success' : 'error', text: res.message });
              if (typeof res?.is_active === 'boolean') setIsActive(res.is_active);
              if (res?.game_statuses) onStatusesChange?.(res.game_statuses);
            }}
          />
          <button
            type="button"
            onClick={async () => {
              const r = await adminFetch('/api/admin/sports/cricket/test-api', { method: 'POST' });
              setMsg({
                type: r.ok && r.data.success ? 'success' : 'error',
                text: r.data.message || `Latency: ${r.data.latency_ms}ms, Matches: ${r.data.total_matches_found}`,
              });
            }}
            className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-bold"
          >
            Test CricAPI
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await adminFetch('/api/admin/sports/cricket/sync', { method: 'POST' });
              setMsg({ type: r.ok && r.data?.success ? 'success' : 'error', text: r.data.message });
              load();
            }}
            className="btn btn-sm btn-primary rounded-pill px-3 fw-bold"
          >
            <i className="fa-solid fa-rotate me-1"></i> Sync Matches Now
          </button>
        </div>
      </div>

      <FlashAlert msg={msg} onClose={() => setMsg(null)} />

      {matches.length === 0 ? (
        <div className="card-custom p-5 text-center text-muted">No cricket matches synced yet. Click Sync Matches Now.</div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {matches.map((m) => (
            <div key={m.id} className="card-custom mb-0">
              <div className="card-custom-header">
                <h6 className="card-custom-title mb-0">
                  <i className="fa-solid fa-trophy text-warning"></i>
                  <span>{m.title} ({String(m.status || '').toUpperCase()})</span>
                </h6>
                <span className="font-monospace small text-muted">{[m.score_team_a, m.score_team_b].filter(Boolean).join(' vs ') || 'Pre-match'}</span>
              </div>
              <div className="card-custom-body">
                <div className="row g-3">
                  {m.markets.map((mk) => (
                    <div key={mk.id} className="col-md-6">
                      <div className="p-3 rounded-3 border bg-light h-100">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <strong className="small">{mk.market_name}</strong>
                          <span className="badge bg-dark text-uppercase">{mk.status}</span>
                        </div>
                        <div className="d-flex flex-wrap gap-2">
                          {mk.runners.map((rn) => (
                            <button
                              key={rn._id}
                              type="button"
                              disabled={mk.status === 'settled'}
                              onClick={async () => {
                                const res = await adminFetch('/api/admin/sports/cricket/settle', {
                                  method: 'POST',
                                  body: JSON.stringify({ market_id: mk.id, winning_runner_id: rn._id }),
                                });
                                setMsg({ type: res.ok && res.data?.success ? 'success' : 'error', text: res.data.message });
                                load();
                              }}
                              className="btn btn-sm btn-outline-success rounded-pill fw-bold"
                            >
                              Settle: {rn.runnerName}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
