import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BootstrapPagination, fmtIst, fmtMoney } from '../components/AdminUI';
import { adminFetch } from '../utils/api';

const GAME_TABS = [
  { key: 'all', label: 'All Games' },
  { key: 'horse_racing', label: 'Horse Racing', countKey: 'horse_racing_count' },
  { key: 'roulette', label: 'Roulette 36x', countKey: 'roulette_count' },
  { key: 'aviator', label: 'Aviator', countKey: 'aviator_count' },
  { key: 'mines', label: 'Mines 5x5', countKey: 'mines_count' },
  { key: 'vortex', label: 'Vortex Wheel', countKey: 'vortex_count' },
  { key: 'andar_bahar', label: 'Andar Bahar', countKey: 'andar_count' },
  { key: 'teen_patti', label: 'Teen Patti', countKey: 'teen_patti_count' },
  { key: 'dragon_tiger', label: 'Dragon Tiger', countKey: 'dragon_tiger_count' },
  { key: 'cricket', label: 'Cricket', countKey: 'cricket_count' },
  { key: 'lottery', label: '2D Lottery', countKey: 'lottery_count' },
  { key: 'wingo', label: 'WinGo', countKey: 'wingo_count' },
  { key: 'wingo_30s', label: 'WinGo 30s' },
  { key: 'wingo_1m', label: 'WinGo 1m' },
  { key: 'wingo_3m', label: 'WinGo 3m' },
  { key: 'wingo_5m', label: 'WinGo 5m' },
];

export function AllBetsPage() {
  const [game, setGame] = useState('all');
  const [filterPreset, setFilterPreset] = useState('all');
  const [status, setStatus] = useState('all');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');
  const [querySearch, setQuerySearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ stats: {}, spotlight: {}, pagination: { page: 1, per_page: 20, total: 0, last_page: 1 }, bets: [] });

  const load = useCallback(async () => {
    const params = new URLSearchParams({
      game,
      filter: filterPreset,
      status,
      page: String(page),
      ...(date && { date }),
      ...(querySearch && { search: querySearch }),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/bets?${params.toString()}`);
    if (ok && res.success) setData(res);
  }, [game, filterPreset, status, page, date, querySearch]);

  useEffect(() => {
    load();
  }, [load]);

  const st = data.stats || {};
  const sp = data.spotlight || {};
  const topBet = sp.topBet || sp.top_bet;
  const topColor = sp.topColorUser || sp.top_color_user;
  const topNumber = sp.topNumberUser || sp.top_number_user;
  const margin = st.total_volume > 0 ? ((st.net_profit / st.total_volume) * 100).toFixed(1) : '0.0';

  return (
    <div>
      {/* Header + 6 Quick Control Shortcuts */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-receipt text-primary me-2"></i> All Game Bets Monitor
          </h4>
          <small className="text-muted">Live monitor across Aviator, WinGo, Lottery, Mines, Vortex, Cards, Roulette &amp; Derby.</small>
        </div>
        <div className="d-flex flex-wrap gap-1">
          {[
            ['/horse-racing', 'fa-horse-head', 'Derby'],
            ['/roulette', 'fa-dharmachakra', 'Roulette'],
            ['/aviator', 'fa-plane-departure', 'Aviator'],
            ['/andar-bahar', 'fa-layer-group', 'Andar Bahar'],
            ['/wingo', 'fa-gamepad', 'WinGo'],
            ['/results', 'fa-sliders', '2D Slot'],
          ].map(([to, ic, lbl]) => (
            <Link key={to} to={to} className="btn btn-sm btn-outline-secondary rounded-pill px-2 fw-bold">
              <i className={`fa-solid ${ic} me-1`}></i> {lbl}
            </Link>
          ))}
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Bets Placed</div>
              <div className="stat-value font-monospace">{st.total_bets || 0}</div>
              <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                Derby {st.horse_racing_count || 0} &bull; Rou {st.roulette_count || 0} &bull; Av {st.aviator_count || 0} &bull; Min {st.mines_count || 0}
              </div>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(2,132,199,0.12)', color: '#0284c7' }}>
              <i className="fa-solid fa-dice"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Wagered Pool</div>
              <div className="stat-value font-monospace text-warning">₹{fmtMoney(st.total_volume)}</div>
              <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                All active &amp; settled game modules
              </div>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}>
              <i className="fa-solid fa-wallet"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Payouts Won</div>
              <div className="stat-value font-monospace text-success">₹{fmtMoney(st.total_payout)}</div>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
              <i className="fa-solid fa-hand-holding-dollar"></i>
            </div>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="stat-card">
            <div>
              <div className="stat-label">Net House Profit</div>
              <div className={`stat-value font-monospace ${(st.net_profit || 0) >= 0 ? 'text-primary' : 'text-danger'}`}>
                ₹{fmtMoney(st.net_profit)}
              </div>
              <div className="d-flex gap-1 mt-1">
                <span className="badge bg-info-subtle text-info">{margin}% Margin</span>
                {st.total_commission > 0 && <span className="badge bg-success-subtle text-success">₹{fmtMoney(st.total_commission, 0)} Cut</span>}
              </div>
            </div>
            <div className="stat-icon" style={{ background: 'rgba(124,58,237,0.12)', color: '#7c3aed' }}>
              <i className="fa-solid fa-sack-dollar"></i>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Spotlight Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 text-white h-100" style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)' }}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small fw-bold text-warning">
                <i className="fa-solid fa-fire me-1"></i> HIGHEST BET AMOUNT
              </span>
              <button type="button" onClick={() => { setFilterPreset('higher_amount'); setPage(1); }} className="btn btn-xs btn-outline-warning rounded-pill py-0 px-2 small">
                View All High
              </button>
            </div>
            {topBet ? (
              <div>
                <div className="fs-4 fw-bold font-monospace">₹{fmtMoney(topBet.amount)}</div>
                <div className="small text-white-50">
                  {topBet.player} ({topBet.phone}) &bull; {topBet.game_label}: {topBet.selection}
                </div>
              </div>
            ) : (
              <div className="small text-white-50">No bets yet</div>
            )}
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 text-white h-100" style={{ background: 'linear-gradient(135deg, #4a044e, #701a75)' }}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small fw-bold text-info">
                <i className="fa-solid fa-palette me-1"></i> HIGHER COLOR USER
              </span>
              <button type="button" onClick={() => { setFilterPreset('higher_color_user'); setPage(1); }} className="btn btn-xs btn-outline-info rounded-pill py-0 px-2 small">
                View Color Bets
              </button>
            </div>
            {topColor ? (
              <div>
                <div className="fs-4 fw-bold font-monospace">₹{fmtMoney(topColor.amount)}</div>
                <div className="small text-white-50">
                  {topColor.player} &bull; {topColor.selection} (#{topColor.round_id})
                </div>
              </div>
            ) : (
              <div className="small text-white-50">No color bets yet</div>
            )}
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 text-white h-100" style={{ background: 'linear-gradient(135deg, #0c4a6e, #0369a1)' }}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="small fw-bold text-light">
                <i className="fa-solid fa-hashtag me-1"></i> HIGHER NUMBER USER
              </span>
              <button type="button" onClick={() => { setFilterPreset('higher_no_user'); setPage(1); }} className="btn btn-xs btn-outline-light rounded-pill py-0 px-2 small">
                View Number Bets
              </button>
            </div>
            {topNumber ? (
              <div>
                <div className="fs-4 fw-bold font-monospace">₹{fmtMoney(topNumber.amount)}</div>
                <div className="small text-white-50">
                  {topNumber.player} &bull; #{topNumber.selection} ({topNumber.game_label})
                </div>
              </div>
            ) : (
              <div className="small text-white-50">No number bets yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="card border-0 shadow-sm rounded-4 mb-4 p-3">
        <ul className="nav nav-pills gap-1 mb-3 flex-wrap">
          {GAME_TABS.map((t) => (
            <li key={t.key} className="nav-item">
              <button
                type="button"
                onClick={() => {
                  setGame(t.key);
                  setPage(1);
                }}
                className={`nav-link btn-sm rounded-pill py-1 px-3 fw-bold small ${game === t.key ? 'active' : 'bg-light text-dark'}`}
              >
                {t.label}
                {t.countKey && st[t.countKey] > 0 && <span className="badge bg-dark bg-opacity-25 ms-1">{st[t.countKey]}</span>}
              </button>
            </li>
          ))}
        </ul>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setQuerySearch(search);
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-4">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search player, phone, round..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={filterPreset} onChange={(e) => { setFilterPreset(e.target.value); setPage(1); }}>
              <option value="all">Sort: Latest</option>
              <option value="higher_amount">Highest Amount</option>
              <option value="higher_color_user">Color Bets Only</option>
              <option value="higher_no_user">Number Bets Only</option>
            </select>
          </div>
          <div className="col-md-2">
            <select className="form-select form-select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="all">All Status</option>
              <option value="pending">Pending / Active</option>
              <option value="won">Won / Cashed Out</option>
              <option value="lost">Lost / Crashed</option>
            </select>
          </div>
          <div className="col-md-2">
            <input type="date" className="form-control form-control-sm font-monospace" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} />
          </div>
          <div className="col-md-2 d-flex gap-1">
            <button type="submit" className="btn btn-sm btn-primary flex-grow-1 fw-bold">
              <i className="fa-solid fa-filter me-1"></i> Filter
            </button>
            <button
              type="button"
              onClick={() => {
                setGame('all');
                setFilterPreset('all');
                setStatus('all');
                setDate('');
                setSearch('');
                setQuerySearch('');
                setPage(1);
              }}
              className="btn btn-sm btn-outline-secondary"
            >
              <i className="fa-solid fa-rotate-left"></i>
            </button>
          </div>
        </form>
      </div>

      {/* Bets Table */}
      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-header bg-white py-3 px-4 border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0 text-dark">
            <i className="fa-solid fa-list-check text-primary me-2"></i> Bet Transactions List
          </h6>
          <span className="badge bg-primary-subtle text-primary rounded-pill">{data.pagination?.total || 0} matching bets</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light text-muted">
              <tr>
                <th>ID &amp; Date</th>
                <th>Player Details</th>
                <th>Game Name</th>
                <th>Slot / Round</th>
                <th>Bet Selection</th>
                <th>Bet Amount</th>
                <th>Status</th>
                <th className="text-end">Win / Payout</th>
              </tr>
            </thead>
            <tbody>
              {data.bets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-5 text-muted">
                    <i className="fa-solid fa-inbox fs-1 d-block mb-2 opacity-50"></i>
                    No bets found for the selected filter.
                  </td>
                </tr>
              ) : (
                data.bets.map((b) => (
                  <tr key={b.id}>
                    <td className="text-muted text-nowrap">
                      <div className="font-monospace fw-bold">#{String(b.id).slice(-6)}</div>
                      <small>{fmtIst(b.created_at)}</small>
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{b.player}</div>
                      <small className="text-muted font-monospace">{b.phone}</small>
                    </td>
                    <td>
                      <span className="badge bg-primary-subtle text-primary rounded-pill px-2">{b.game_label}</span>
                    </td>
                    <td className="font-monospace">{b.round_id}</td>
                    <td>
                      <span className="badge bg-dark text-white font-monospace">{b.detail}</span>
                    </td>
                    <td className="font-monospace fw-bold text-warning">₹{fmtMoney(b.amount)}</td>
                    <td>
                      {b.status === 'won' ? (
                        <span className="badge bg-success-subtle text-success rounded-pill px-2">
                          Won {b.multiplier ? `(${Number(b.multiplier).toFixed(2)}x)` : ''}
                        </span>
                      ) : b.status === 'lost' ? (
                        <span className="badge bg-danger-subtle text-danger rounded-pill px-2">Lost</span>
                      ) : (
                        <span className="badge bg-warning-subtle text-warning rounded-pill px-2">{b.status}</span>
                      )}
                    </td>
                    <td className="text-end font-monospace fw-bold">
                      {b.win_amount > 0 ? (
                        <div>
                          <span className="text-success">+₹{fmtMoney(b.win_amount)}</span>
                          {b.commission_amount > 0 && (
                            <div className="text-muted" style={{ fontSize: '0.68rem' }}>
                              (-₹{fmtMoney(b.commission_amount)} fee)
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted">₹0.00</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="card-footer bg-light py-3 px-4">
          <BootstrapPagination pagination={data.pagination} onPageChange={(p) => setPage(p)} />
        </div>
      </div>
    </div>
  );
}
