import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BootstrapPagination, FlashAlert, fmtIst, fmtMoney } from '../components/AdminUI';
import { adminFetch } from '../utils/api';

const LOADING_BOX = (
  <div className="p-5 text-center text-muted fw-semibold">
    <span className="spinner-border spinner-border-sm me-2 text-primary"></span>
    Loading winners list...
  </div>
);

/* ══════════════════════════════════════════════════════════════
   1. AVIATOR WINNERS (GET /api/admin/aviator/winners)
   ══════════════════════════════════════════════════════════════ */
export function AviatorWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), ...(search ? { search } : {}) });
    const { ok, data: res } = await adminFetch(`/api/admin/aviator/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;
  const pagination = {
    page: data.page || 1,
    last_page: data.total_pages || 1,
    total: data.total_winners || 0,
    per_page: 25,
  };

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Aviator Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Successful live cashouts across all rounds</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts Credited</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Cumulative cashout winnings returned to players</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-8">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <i className="fa-solid fa-magnifying-glass text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by player name, phone or round ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              <i className="fa-solid fa-filter me-1"></i> Search Winners
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-plane-departure text-danger me-2"></i>Aviator Crash Winners
          </h6>
          <Link to="/aviator" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Aviator Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Round ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Slot</th>
                <th>Bet Amount</th>
                <th>Cashed Out At</th>
                <th>Net Profit</th>
                <th>Total Payout</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    No Aviator winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w.id}>
                    <td className="font-monospace small fw-semibold text-primary">#{w.round_id}</td>
                    <td className="fw-bold text-dark">{w.player}</td>
                    <td className="small text-muted">{w.phone}</td>
                    <td>
                      <span className="badge bg-light text-dark border">Slot {w.bet_slot || 1}</span>
                    </td>
                    <td className="fw-semibold">₹{fmtMoney(w.amount)}</td>
                    <td>
                      <span className="badge bg-info bg-opacity-10 text-info border border-info font-monospace">
                        {Number(w.cashout_multiplier || 0).toFixed(2)}x
                      </span>
                    </td>
                    <td className="text-success fw-semibold">+₹{fmtMoney(w.profit)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.win_amount)}</td>
                    <td className="small text-muted">{fmtIst(w.cashed_out_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   2. 2-DIGIT LOTTERY WINNERS (GET /api/admin/winners)
   ══════════════════════════════════════════════════════════════ */
export function LotteryWinnersPage() {
  const [data, setData] = useState(null);
  const [date, setDate] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      ...(date ? { date } : {}),
      ...(slotTime ? { slot_time: slotTime } : {}),
      ...(search ? { search } : {}),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, date, slotTime, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Winning 2-Digit Slot tickets</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Prize Payouts</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Credited prize pool after commission</div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card-custom stat-card border-warning p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Wagered on Winning Bets</div>
            <div className="fs-3 fw-bold text-warning">₹{fmtMoney(data.total_wager)}</div>
            <div className="small text-muted">Original stake on winning numbers</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-end"
        >
          <div className="col-md-3">
            <label className="form-label small fw-bold text-muted mb-1">Draw Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-bold text-muted mb-1">Slot Time</label>
            <select
              className="form-select form-select-sm"
              value={slotTime}
              onChange={(e) => {
                setSlotTime(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Slots</option>
              {[
                '10:00 AM',
                '11:00 AM',
                '12:00 PM',
                '01:00 PM',
                '02:00 PM',
                '03:00 PM',
                '04:00 PM',
                '05:00 PM',
                '06:00 PM',
                '07:00 PM',
                '08:00 PM',
                '09:00 PM',
                '10:00 PM',
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-bold text-muted mb-1">Search Player</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Player name or phone..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-2 d-flex gap-2">
            <button type="submit" className="btn btn-sm btn-primary fw-semibold flex-grow-1">
              Apply
            </button>
            {(date || slotTime || search) && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setDate('');
                  setSlotTime('');
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-trophy text-warning me-2"></i>2-Digit Slot Lottery Winners
          </h6>
          <Link to="/results" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Draw Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Draw Date</th>
                <th>Slot</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Wallet Balance</th>
                <th>Winning No</th>
                <th>Stake</th>
                <th>Commission</th>
                <th>Prize Payout</th>
                <th>Placed At</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="10" className="text-center py-5 text-muted">
                    No 2-Digit Slot winners found matching these filters.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w._id}>
                    <td className="small fw-semibold">{w.resultDate}</td>
                    <td>
                      <span className="badge bg-primary bg-opacity-10 text-primary border border-primary">
                        {w.slotTime || w.slotKey}
                      </span>
                    </td>
                    <td className="fw-bold">
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="text-decoration-none text-dark">
                          {w.user.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="small text-muted">{w.user?.phone || '-'}</td>
                    <td className="small fw-semibold text-secondary">₹{fmtMoney(w.user?.balance)}</td>
                    <td>
                      <span className="badge bg-dark font-monospace fs-6 px-3">
                        {String(w.chosenNumber).padStart(2, '0')}
                      </span>
                    </td>
                    <td className="fw-semibold">₹{fmtMoney(w.amount)}</td>
                    <td className="small text-muted">₹{fmtMoney(w.commissionAmount)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                    <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   3. WINGO COLOR WINNERS (GET /api/admin/wingo/winners)
   ══════════════════════════════════════════════════════════════ */
export function WingoWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      ...(search ? { search } : {}),
      ...(type ? { type } : {}),
      ...(date ? { date } : {}),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/wingo/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search, type, date]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total WinGo Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Winning Color, Size & Number predictions</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total WinGo Payouts</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Settled winnings credited across WinGo timers</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-end"
        >
          <div className="col-md-3">
            <label className="form-label small fw-bold text-muted mb-1">Timer Mode</label>
            <select
              className="form-select form-select-sm"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Timers</option>
              <option value="30s">WinGo 30s</option>
              <option value="1m">WinGo 1m</option>
              <option value="3m">WinGo 3m</option>
              <option value="5m">WinGo 5m</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-bold text-muted mb-1">Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-bold text-muted mb-1">Search Player / Period</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Name, phone or Period ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-2 d-flex gap-2">
            <button type="submit" className="btn btn-sm btn-primary fw-semibold flex-grow-1">
              Filter
            </button>
            {(type || date || search) && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setType('');
                  setDate('');
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-award text-success me-2"></i>WinGo Color Game Winners
          </h6>
          <Link to="/wingo" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-gamepad me-1"></i> WinGo Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Period ID</th>
                <th>Timer</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Selection</th>
                <th>Stake</th>
                <th>Win Payout</th>
                <th>Settled At</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="8" className="text-center py-5 text-muted">
                    No WinGo winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w._id}>
                    <td className="font-monospace small fw-semibold text-primary">#{w.periodId}</td>
                    <td>
                      <span className="badge bg-info bg-opacity-10 text-info border border-info text-uppercase">
                        {w.gameType}
                      </span>
                    </td>
                    <td className="fw-bold">
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="text-decoration-none text-dark">
                          {w.user.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="small text-muted">{w.user?.phone || '-'}</td>
                    <td>
                      <span className="badge bg-light text-dark border text-uppercase me-1">{w.betType}</span>
                      <span className="badge bg-dark text-uppercase">{w.betSelection}</span>
                    </td>
                    <td className="fw-semibold">₹{fmtMoney(w.amount)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                    <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   4. ANDAR BAHAR WINNERS (GET /api/admin/andar-bahar/winners)
   ══════════════════════════════════════════════════════════════ */
export function AndarBaharWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), ...(search ? { search } : {}) });
    const { ok, data: res } = await adminFetch(`/api/admin/andar-bahar/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Andar Bahar Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Settled winning bets on Andar, Bahar & Suit Markets</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts Credited</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Cumulative winning payouts</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Search by player name, phone or round ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              <i className="fa-solid fa-magnifying-glass me-1"></i> Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-layer-group text-warning me-2"></i>Andar Bahar Winners List
          </h6>
          <Link to="/andar-bahar" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Game Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Round ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Selection</th>
                <th>Joker Card</th>
                <th>Winning Side</th>
                <th>Bet Amount</th>
                <th>Win Payout</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    No Andar Bahar winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w._id}>
                    <td className="font-monospace small fw-semibold text-primary">#{w.roundId}</td>
                    <td className="fw-bold">
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="text-decoration-none text-dark">
                          {w.user.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="small text-muted">{w.user?.phone || '-'}</td>
                    <td>
                      <span className="badge bg-light text-dark border text-uppercase me-1">{w.betType}</span>
                      <span className="badge bg-dark text-uppercase">{w.betSelection}</span>
                    </td>
                    <td>
                      <span className="badge bg-warning bg-opacity-25 text-dark font-monospace">
                        {w.joker_card || '-'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge text-uppercase ${
                          String(w.winning_side).toLowerCase() === 'andar' ? 'bg-primary' : 'bg-danger'
                        }`}
                      >
                        {w.winning_side || '-'}
                      </span>
                    </td>
                    <td className="fw-semibold">₹{fmtMoney(w.amount)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                    <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   5. MINES 5x5 WINNERS (GET /api/admin/mines/winners)
   ══════════════════════════════════════════════════════════════ */
export function MinesWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [jackpotOnly, setJackpotOnly] = useState(false);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      ...(search ? { search } : {}),
      ...(jackpotOnly ? { jackpot: '1' } : {}),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/mines/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search, jackpotOnly]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts</div>
            <div className="fs-4 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">{data.total_winners || 0} winning boards</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Highest Single Payout</div>
            <div className="fs-4 fw-bold text-primary">₹{fmtMoney(data.highest_payout)}</div>
            <div className="small text-muted">Top individual Mines cashout</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-info p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Highest Multiplier</div>
            <div className="fs-4 fw-bold text-info">{Number(data.top_multiplier || 0).toFixed(2)}x</div>
            <div className="small text-muted">Best grid progression hit</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-warning p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Jackpot Hits</div>
            <div className="fs-4 fw-bold text-warning">{data.jackpot_winners_count || 0}</div>
            <div className="small text-muted">Lucky Jackpot bonus winners</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-3 align-items-center"
        >
          <div className="col-md-6">
            <input
              type="text"
              className="form-control"
              placeholder="Search player name, phone or game ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <div className="form-check form-switch">
              <input
                className="form-check-input"
                type="checkbox"
                id="minesJackpotSwitch"
                checked={jackpotOnly}
                onChange={(e) => {
                  setJackpotOnly(e.target.checked);
                  setPage(1);
                }}
              />
              <label className="form-check-label fw-semibold small" htmlFor="minesJackpotSwitch">
                <i className="fa-solid fa-crown text-warning me-1"></i> Jackpot Winners Only
              </label>
            </div>
          </div>
          <div className="col-md-3 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              Filter
            </button>
            {(search || jackpotOnly) && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setJackpotOnly(false);
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-bomb text-success me-2"></i>Mines 5x5 Winners Leaderboard
          </h6>
          <Link to="/mines" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Mines Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Game ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Amount</th>
                <th>Mines</th>
                <th>Diamonds Revealed</th>
                <th>Multiplier</th>
                <th>Jackpot Bonus</th>
                <th>Total Win</th>
                <th>Cashed Out</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="10" className="text-center py-5 text-muted">
                    No Mines winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w.id}>
                    <td className="font-monospace small fw-semibold text-primary">#{String(w.game_id).slice(-8)}</td>
                    <td className="fw-bold">{w.player}</td>
                    <td className="small text-muted">{w.phone}</td>
                    <td className="fw-semibold">₹{fmtMoney(w.bet_amount)}</td>
                    <td>
                      <span className="badge bg-danger bg-opacity-10 text-danger border border-danger">
                        {w.mines_count} Mines
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-info bg-opacity-10 text-info border border-info">
                        {w.current_step} Gems
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-dark font-monospace">
                        {Number(w.current_multiplier || 0).toFixed(2)}x
                      </span>
                    </td>
                    <td>
                      {w.is_jackpot_win ? (
                        <span className="badge bg-warning text-dark fw-bold">
                          <i className="fa-solid fa-crown me-1"></i>+₹{fmtMoney(w.jackpot_win_amount)}
                        </span>
                      ) : (
                        <span className="text-muted small">-</span>
                      )}
                    </td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.win_amount)}</td>
                    <td className="small text-muted">{fmtIst(w.cashed_out_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   6. VORTEX WHEEL WINNERS (GET /api/admin/vortex/winners)
   ══════════════════════════════════════════════════════════════ */
export function VortexWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), ...(search ? { search } : {}) });
    const { ok, data: res } = await adminFetch(`/api/admin/vortex/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;
  const currentPage = data.pagination?.page || 1;
  const perPage = data.pagination?.per_page || 25;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts</div>
            <div className="fs-4 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Cumulative Vortex payouts</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Highest Single Payout</div>
            <div className="fs-4 fw-bold text-primary">₹{fmtMoney(data.highest_payout)}</div>
            <div className="small text-muted">Biggest wheel win</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-info p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Highest Multiplier</div>
            <div className="fs-4 fw-bold text-info">{Number(data.top_multiplier || 0).toFixed(2)}x</div>
            <div className="small text-muted">Peak Vortex multiplier</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-warning p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Winning Rounds</div>
            <div className="fs-4 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Profitable sessions completed</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Search by player name, phone or session ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              <i className="fa-solid fa-magnifying-glass me-1"></i> Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-arrows-spin text-info me-2"></i>Vortex Wheel Top Winners
          </h6>
          <Link to="/vortex" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Vortex Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Session ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Amount</th>
                <th>Ring Level</th>
                <th>Multiplier</th>
                <th>50% Part Cashout</th>
                <th>Spins</th>
                <th>Total Win</th>
                <th>Updated At</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="11" className="text-center py-5 text-muted">
                    No Vortex winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w, idx) => {
                  const rank = (currentPage - 1) * perPage + idx + 1;
                  return (
                    <tr key={w.id}>
                      <td>
                        {rank <= 3 ? (
                          <span
                            className={`badge ${
                              rank === 1 ? 'bg-warning text-dark' : rank === 2 ? 'bg-secondary' : 'bg-danger'
                            }`}
                          >
                            <i className="fa-solid fa-trophy me-1"></i>#{rank}
                          </span>
                        ) : (
                          <span className="text-muted fw-semibold small">#{rank}</span>
                        )}
                      </td>
                      <td className="font-monospace small fw-semibold text-primary">
                        #{String(w.game_id).slice(-8)}
                      </td>
                      <td className="fw-bold">{w.player}</td>
                      <td className="small text-muted">{w.phone}</td>
                      <td className="fw-semibold">₹{fmtMoney(w.bet_amount)}</td>
                      <td>
                        <span className="badge bg-info bg-opacity-10 text-info border border-info">
                          Ring {w.current_ring}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-dark font-monospace">
                          {Number(w.current_multiplier || 0).toFixed(2)}x
                        </span>
                      </td>
                      <td className="small text-primary fw-semibold">
                        {Number(w.part_cashout_amount || 0) > 0 ? `₹${fmtMoney(w.part_cashout_amount)}` : '-'}
                      </td>
                      <td className="small fw-semibold">{w.spin_count || 0}</td>
                      <td className="fw-bold text-success fs-6">₹{fmtMoney(w.win_amount)}</td>
                      <td className="small text-muted">{fmtIst(w.updated_at)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   7. TEEN PATTI WINNERS (GET /api/admin/teen-patti/winners)
   ══════════════════════════════════════════════════════════════ */
export function TeenPattiWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), ...(search ? { search } : {}) });
    const { ok, data: res } = await adminFetch(`/api/admin/teen-patti/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Teen Patti Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Winning bets across Player A / B & Pair Plus markets</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts Credited</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Settled 20-20 Teen Patti payouts</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Search player name, phone or round ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              <i className="fa-solid fa-magnifying-glass me-1"></i> Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-heart text-danger me-2"></i>20-20 Teen Patti Winners
          </h6>
          <Link to="/teen-patti" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Teen Patti Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Round ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Market</th>
                <th>Round Winner</th>
                <th>Winning Hand Rank</th>
                <th>Stake</th>
                <th>Win Payout</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    No Teen Patti winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w._id}>
                    <td className="font-monospace small fw-semibold text-primary">#{w.roundId}</td>
                    <td className="fw-bold">
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="text-decoration-none text-dark">
                          {w.user.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="small text-muted">{w.user?.phone || '-'}</td>
                    <td>
                      <span className="badge bg-dark text-uppercase">{w.betType}</span>
                    </td>
                    <td>
                      <span className="badge bg-primary bg-opacity-10 text-primary border border-primary text-uppercase">
                        {w.round_winner || '-'}
                      </span>
                    </td>
                    <td className="small fw-semibold text-dark">{w.winning_rank_title || '-'}</td>
                    <td className="fw-semibold">₹{fmtMoney(w.betAmount)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                    <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   8. DRAGON TIGER WINNERS (GET /api/admin/dragon-tiger/winners)
   ══════════════════════════════════════════════════════════════ */
export function DragonTigerWinnersPage() {
  const [data, setData] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), ...(search ? { search } : {}) });
    const { ok, data: res } = await adminFetch(`/api/admin/dragon-tiger/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-6">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Dragon Tiger Winners</div>
            <div className="fs-3 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">Winning predictions across Dragon, Tiger & Tie</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts Credited</div>
            <div className="fs-3 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">Cumulative settled payouts</div>
          </div>
        </div>
      </div>

      <div className="card-custom p-3 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-center"
        >
          <div className="col-md-8">
            <input
              type="text"
              className="form-control"
              placeholder="Search player name, phone or round ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-4 d-flex gap-2">
            <button type="submit" className="btn btn-primary fw-semibold flex-grow-1">
              <i className="fa-solid fa-magnifying-glass me-1"></i> Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-dragon text-danger me-2"></i>Dragon Tiger Live Winners
          </h6>
          <Link to="/dragon-tiger" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Dragon Tiger Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Round ID</th>
                <th>Player</th>
                <th>Phone</th>
                <th>Bet Market</th>
                <th>Outcome</th>
                <th>Dragon vs Tiger</th>
                <th>Stake</th>
                <th>Win Payout</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    No Dragon Tiger winners found.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => (
                  <tr key={w._id}>
                    <td className="font-monospace small fw-semibold text-primary">#{w.roundId}</td>
                    <td className="fw-bold">
                      {w.user?._id ? (
                        <Link to={`/ledger/${w.user._id}`} className="text-decoration-none text-dark">
                          {w.user.name}
                        </Link>
                      ) : (
                        'Unknown'
                      )}
                    </td>
                    <td className="small text-muted">{w.user?.phone || '-'}</td>
                    <td>
                      <span className="badge bg-dark text-uppercase">{w.betType}</span>
                    </td>
                    <td>
                      <span
                        className={`badge text-uppercase ${
                          w.hand_outcome === 'dragon'
                            ? 'bg-danger'
                            : w.hand_outcome === 'tiger'
                            ? 'bg-warning text-dark'
                            : 'bg-success'
                        }`}
                      >
                        {w.hand_outcome || '-'}
                      </span>
                    </td>
                    <td className="font-monospace small fw-semibold">
                      {w.dragon_card || '?'} vs {w.tiger_card || '?'}
                    </td>
                    <td className="fw-semibold">₹{fmtMoney(w.betAmount)}</td>
                    <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                    <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   9. HORSE RACING WINNERS (GET /api/admin/horse-racing/winners)
   ══════════════════════════════════════════════════════════════ */
export function HorseRacingWinnersPage() {
  const [data, setData] = useState(null);
  const [quickFilter, setQuickFilter] = useState('');
  const [date, setDate] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [horseId, setHorseId] = useState('');
  const [betType, setBetType] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [perPage, setPerPage] = useState('25');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      per_page: perPage,
      ...(quickFilter ? { quick_filter: quickFilter } : {}),
      ...(date ? { date } : {}),
      ...(dateFrom ? { date_from: dateFrom } : {}),
      ...(dateTo ? { date_to: dateTo } : {}),
      ...(horseId ? { horse_id: horseId } : {}),
      ...(betType ? { bet_type: betType } : {}),
      ...(search ? { search } : {}),
    });
    const { ok, data: res } = await adminFetch(`/api/admin/horse-racing/winners?${qs}`);
    if (ok && res?.success) setData(res);
  }, [page, perPage, quickFilter, date, dateFrom, dateTo, horseId, betType, search]);

  useEffect(() => {
    load();
  }, [load]);

  const resetAll = () => {
    setQuickFilter('');
    setDate('');
    setDateFrom('');
    setDateTo('');
    setHorseId('');
    setBetType('');
    setSearchInput('');
    setSearch('');
    setPerPage('25');
    setPage(1);
  };

  if (!data) return LOADING_BOX;

  return (
    <div>
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card-custom stat-card border-primary p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Winning Bets</div>
            <div className="fs-4 fw-bold text-dark">{Number(data.total_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">
              All-time: <strong>{Number(data.all_time_winners || 0).toLocaleString()}</strong>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-success p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Payouts</div>
            <div className="fs-4 fw-bold text-success">₹{fmtMoney(data.total_payout)}</div>
            <div className="small text-muted">
              All-time: <strong>₹{fmtMoney(data.all_time_payout)}</strong>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-info p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Total Stakes Wagered</div>
            <div className="fs-4 fw-bold text-info">₹{fmtMoney(data.total_wagered)}</div>
            <div className="small text-muted">Staked on matching winning tickets</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card-custom stat-card border-warning p-3">
            <div className="small text-uppercase fw-bold text-muted mb-1">Today's Winners</div>
            <div className="fs-4 fw-bold text-warning">{Number(data.today_winners || 0).toLocaleString()}</div>
            <div className="small text-muted">
              Today payout: <strong>₹{fmtMoney(data.today_payout)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Filter Pills + Detailed Filters */}
      <div className="card-custom p-3 mb-4">
        <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
          <span className="small fw-bold text-muted text-uppercase me-1">Quick Range:</span>
          {[
            ['', 'All Time'],
            ['today', 'Today'],
            ['yesterday', 'Yesterday'],
            ['7days', 'Last 7 Days'],
            ['month', 'This Month'],
          ].map(([val, label]) => (
            <button
              key={val || 'all'}
              type="button"
              onClick={() => {
                setQuickFilter(val);
                setDate('');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className={`btn btn-sm rounded-pill fw-semibold ${
                quickFilter === val ? 'btn-primary' : 'btn-outline-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="row g-2 align-items-end"
        >
          <div className="col-md-3">
            <label className="form-label small fw-bold text-muted mb-1">Search Player / Race ID</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Player, phone or Round ID..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-bold text-muted mb-1">Exact Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setQuickFilter('');
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-bold text-muted mb-1">From Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setQuickFilter('');
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-bold text-muted mb-1">To Date</label>
            <input
              type="date"
              className="form-control form-control-sm"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setQuickFilter('');
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-1">
            <label className="form-label small fw-bold text-muted mb-1">Horse</label>
            <select
              className="form-select form-select-sm"
              value={horseId}
              onChange={(e) => {
                setHorseId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              {[1, 2, 3, 4, 5, 6].map((h) => (
                <option key={h} value={String(h)}>
                  #{h}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small fw-bold text-muted mb-1">Bet</label>
            <select
              className="form-select form-select-sm"
              value={betType}
              onChange={(e) => {
                setBetType(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="win">Win</option>
              <option value="place">Place</option>
              <option value="show">Show</option>
            </select>
          </div>
          <div className="col-md-1">
            <label className="form-label small fw-bold text-muted mb-1">Rows</label>
            <select
              className="form-select form-select-sm"
              value={perPage}
              onChange={(e) => {
                setPerPage(e.target.value);
                setPage(1);
              }}
            >
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
          <div className="col-12 d-flex justify-content-end gap-2 mt-2">
            <button type="submit" className="btn btn-sm btn-primary fw-semibold px-3">
              <i className="fa-solid fa-filter me-1"></i> Apply Filters
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary px-3" onClick={resetAll}>
              Reset All
            </button>
          </div>
        </form>
      </div>

      <div className="card-custom overflow-hidden">
        <div className="p-3 bg-white border-bottom d-flex justify-content-between align-items-center">
          <h6 className="fw-bold mb-0">
            <i className="fa-solid fa-horse-head text-warning me-2"></i>Horse Racing Derby Winners
          </h6>
          <Link to="/horse-racing" className="btn btn-sm btn-outline-primary rounded-pill">
            <i className="fa-solid fa-sliders me-1"></i> Derby Control
          </Link>
        </div>
        <div className="table-responsive">
          <table className="table table-custom table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Race ID</th>
                <th>Player</th>
                <th>Runner / Horse</th>
                <th>Market Type</th>
                <th>Stake</th>
                <th>Odds</th>
                <th>Net Profit</th>
                <th>Total Payout</th>
                <th>Time (IST)</th>
              </tr>
            </thead>
            <tbody>
              {!data.winners?.length ? (
                <tr>
                  <td colSpan="9" className="text-center py-5 text-muted">
                    No Horse Racing winners match your criteria.
                  </td>
                </tr>
              ) : (
                data.winners.map((w) => {
                  const netProfit = Math.max(0, Number(w.winAmount || 0) - Number(w.betAmount || 0));
                  return (
                    <tr key={w._id}>
                      <td className="font-monospace small fw-semibold text-primary">#{w.roundId}</td>
                      <td>
                        {w.user?._id ? (
                          <Link to={`/ledger/${w.user._id}`} className="fw-bold text-decoration-none text-dark">
                            {w.user.name}
                          </Link>
                        ) : (
                          <span className="fw-bold">Unknown</span>
                        )}
                        <div className="small text-muted">{w.user?.phone || '-'}</div>
                      </td>
                      <td>
                        <span className="badge bg-warning bg-opacity-25 text-dark me-1">#{w.horseId}</span>
                        <span className="fw-semibold small">{w.horseName}</span>
                      </td>
                      <td>
                        <span className="badge bg-dark text-uppercase">{w.betType}</span>
                      </td>
                      <td className="fw-semibold">₹{fmtMoney(w.betAmount)}</td>
                      <td>
                        <span className="badge bg-info bg-opacity-10 text-info border border-info font-monospace">
                          {Number(w.odds || 0).toFixed(2)}x
                        </span>
                      </td>
                      <td className="text-success fw-semibold">+₹{fmtMoney(netProfit)}</td>
                      <td className="fw-bold text-success fs-6">₹{fmtMoney(w.winAmount)}</td>
                      <td className="small text-muted">{fmtIst(w.createdAt)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <BootstrapPagination pagination={data.pagination} onPageChange={setPage} />
      </div>
    </div>
  );
}
