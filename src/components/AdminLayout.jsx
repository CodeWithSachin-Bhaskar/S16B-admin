import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { adminFetch } from '../utils/api';
import { swalConfirm, swalToast } from '../utils/swal';

const PLAYER_URL = import.meta.env.VITE_PLAYER_URL || 'http://localhost:5173';

const ROUTE_TITLES = [
  ['/', 'Executive Admin Dashboard'],
  ['/users', 'Users Management'],
  ['/ledger/', 'Player Ledger Statement'],
  ['/ledger', 'Player Account Ledger'],
  ['/roles', 'Staff & Role Permissions (RBAC)'],
  ['/payments/deposits', 'Deposit Requests Queue'],
  ['/payments/withdrawals', 'Withdrawal Requests Queue'],
  ['/payments/daily', 'Daily Transactions Detail'],
  ['/payments/settings', 'QR, Limits & Commission Settings'],
  ['/support', 'Support Contacts (Email)'],
  ['/bets', 'All Game Bets Monitor'],
  ['/aviator', 'Aviator Live Control & Risk Hub'],
  ['/results', '2-Digit Lottery Control'],
  ['/wingo', 'WinGo Color Game Control'],
  ['/andar-bahar', 'Andar Bahar Live Control'],
  ['/mines', 'Mines 5x5 Live Control & Risk Engine'],
  ['/vortex', 'Vortex Wheel Live Control'],
  ['/teen-patti', '20-20 Teen Patti Control'],
  ['/dragon-tiger', 'Dragon Tiger Control'],
  ['/roulette', 'European Roulette 36x Control'],
  ['/horse-racing', 'Horse Racing Derby Control'],
  ['/sports/cricket', 'Cricket Sportsbook Control'],
  ['/winners/lottery', '2-Digit Slot Winners List'],
  ['/winners/wingo', 'WinGo Color Winners List'],
  ['/winners/andar-bahar', 'Andar Bahar Winners List'],
  ['/winners/aviator', 'Aviator Winners List'],
  ['/winners/mines', 'Mines 5x5 Winners List'],
  ['/winners/vortex', 'Vortex Wheel Winners List'],
  ['/winners/teen-patti', 'Teen Patti Winners List'],
  ['/winners/dragon-tiger', 'Dragon Tiger Winners List'],
  ['/winners/horse-racing', 'Horse Racing Winners List'],
];

function SidebarDropdown({ label, icon, badge, isOpen, hasActive, onToggle, children }) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`sidebar-dropdown-btn ${isOpen ? 'is-open' : ''} ${hasActive && !isOpen ? 'has-active' : ''}`}
      >
        <span className="d-flex align-items-center gap-2 text-truncate">
          <i className={`${icon} fa-fw`} style={{ width: '18px', textAlign: 'center' }}></i>
          <span>{label}</span>
        </span>
        <span className="d-flex align-items-center gap-2 flex-shrink-0">
          {badge}
          <i
            className="fa-solid fa-chevron-down small"
            style={{
              fontSize: '0.7rem',
              transition: 'transform 0.2s',
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          ></i>
        </span>
      </button>
      {isOpen && <div className="sidebar-sublist">{children}</div>}
    </div>
  );
}

export default function AdminLayout({ adminUser, gameStatuses = {}, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ pending_deposits: 0, pending_withdrawals: 0, active_mines: 0, active_vortex: 0 });
  const [istClock, setIstClock] = useState(() =>
    new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  );
  const location = useLocation();

  const hasPerm = (perm) => {
    if (!perm) return true;
    const role = adminUser?.admin_role;
    if (!role || role.slug === 'super-admin' || role.is_system) return true;
    return Array.isArray(role.permissions) && role.permissions.includes(perm);
  };

  useEffect(() => {
    const syncCounts = () => {
      adminFetch('/api/admin/sidebar-counts').then(({ ok, data }) => {
        if (ok && data?.success && data.counts) setCounts(data.counts);
      });
    };
    syncCounts();
    const timer = setInterval(syncCounts, 15000);
    return () => clearInterval(timer);
  }, [location.pathname]);

  useEffect(() => {
    const t = setInterval(() => {
      setIstClock(
        new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    }, 30000);
    return () => clearInterval(t);
  }, []);

  const gameItems = [
    { to: '/results', label: '2digit slot', icon: 'fa-solid fa-sliders text-primary', perm: 'game_lottery', gameKey: 'lottery' },
    { to: '/wingo', label: 'wingo color', icon: 'fa-solid fa-gamepad text-info', perm: 'game_wingo', gameKey: 'wingo' },
    { to: '/andar-bahar', label: 'andar bahar', icon: 'fa-solid fa-layer-group text-warning', perm: 'game_andar_bahar', gameKey: 'andar_bahar' },
    { to: '/aviator', label: 'aviator', icon: 'fa-solid fa-plane-departure text-danger', perm: 'game_aviator', gameKey: 'aviator' },
    { to: '/mines', label: 'mines 5x5', icon: 'fa-solid fa-bomb text-success', perm: 'game_mines', gameKey: 'mines', activeCount: counts.active_mines },
    { to: '/vortex', label: 'vortex wheel', icon: 'fa-solid fa-arrows-spin text-info', perm: 'game_vortex', gameKey: 'vortex', activeCount: counts.active_vortex },
    { to: '/teen-patti', label: 'teen patti', icon: 'fa-solid fa-heart text-danger', perm: 'game_teen_patti', gameKey: 'teen_patti' },
    { to: '/dragon-tiger', label: 'dragon tiger', icon: 'fa-solid fa-dragon text-danger', perm: 'game_dragon_tiger', gameKey: 'dragon_tiger' },
    { to: '/roulette', label: 'roulette 36x', icon: 'fa-solid fa-dharmachakra text-warning', perm: 'game_roulette', gameKey: 'roulette' },
    { to: '/horse-racing', label: 'horse racing', icon: 'fa-solid fa-horse-head text-warning', perm: 'game_horse_racing', gameKey: 'horse_racing' },
    { to: '/sports/cricket', label: 'cricket exchange', icon: 'fa-solid fa-baseball-bat-ball text-info', perm: 'game_cricket', gameKey: 'cricket' },
  ].filter((i) => hasPerm(i.perm));

  const winnerItems = [
    { to: '/winners/lottery', label: '2 digit slot', icon: 'fa-solid fa-trophy text-warning', perm: 'winners_lottery' },
    { to: '/winners/wingo', label: 'wingo color', icon: 'fa-solid fa-award text-success', perm: 'winners_wingo' },
    { to: '/winners/andar-bahar', label: 'andar bahar', icon: 'fa-solid fa-trophy text-warning', perm: 'winners_andar_bahar' },
    { to: '/winners/aviator', label: 'aviator', icon: 'fa-solid fa-trophy text-danger', perm: 'winners_aviator' },
    { to: '/winners/mines', label: 'mines 5x5', icon: 'fa-solid fa-trophy text-success', perm: 'winners_mines' },
    { to: '/winners/vortex', label: 'vortex wheel', icon: 'fa-solid fa-trophy text-info', perm: 'winners_vortex' },
    { to: '/winners/teen-patti', label: 'teen patti', icon: 'fa-solid fa-trophy text-danger', perm: 'winners_teen_patti' },
    { to: '/winners/dragon-tiger', label: 'dragon tiger', icon: 'fa-solid fa-trophy text-danger', perm: 'winners_dragon_tiger' },
    { to: '/winners/horse-racing', label: 'horse racing', icon: 'fa-solid fa-trophy text-warning', perm: 'winners_horse_racing' },
  ].filter((i) => hasPerm(i.perm));

  const isPaymentsRoute = location.pathname.startsWith('/payments') || location.pathname === '/bets';
  const isGamesRoute = gameItems.some((g) => location.pathname === g.to || location.pathname.startsWith(`${g.to}/`));
  const isWinnersRoute = location.pathname.startsWith('/winners');
  const isOverviewRoute = location.pathname.startsWith('/users') || location.pathname.startsWith('/ledger') || location.pathname.startsWith('/roles');

  const [openGroups, setOpenGroups] = useState({
    overview: isOverviewRoute,
    payments: isPaymentsRoute || location.pathname === '/',
    games: isGamesRoute,
    winners: isWinnersRoute,
  });

  useEffect(() => {
    setOpenGroups((prev) => ({
      overview: isOverviewRoute ? true : prev.overview,
      payments: isPaymentsRoute ? true : prev.payments,
      games: isGamesRoute ? true : prev.games,
      winners: isWinnersRoute ? true : prev.winners,
    }));
  }, [isOverviewRoute, isPaymentsRoute, isGamesRoute, isWinnersRoute]);

  const toggleGroup = (k) => setOpenGroups((p) => ({ ...p, [k]: !p[k] }));

  const pageTitle =
    ROUTE_TITLES.find(([p]) => (p === '/' ? location.pathname === '/' : location.pathname.startsWith(p)))?.[1] ||
    'S16B Admin Control Hub';

  const navCls = ({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`;
  const totalPendingPayments = counts.pending_deposits + counts.pending_withdrawals;

  return (
    <div className="admin-shell">
      {sidebarOpen && <div className="admin-sidebar-backdrop d-lg-none" onClick={() => setSidebarOpen(false)} />}

      <aside
        className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}
        onClick={(e) => {
          if (e.target.closest('a')) setSidebarOpen(false);
        }}
      >
        <Link to="/" className="sidebar-brand">
          <i className="fa-solid fa-gem text-info fs-3"></i>
          <div>
            <div className="sidebar-brand-title">
              S16B <span>ADMIN</span>
            </div>
            <div style={{ fontSize: '0.65rem', color: '#38bdf8', fontWeight: 700, letterSpacing: '1px' }}>
              S16B CONTROL HUB
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setSidebarOpen(false);
            }}
            className="btn btn-sm text-light ms-auto d-lg-none p-1"
            aria-label="Close sidebar"
          >
            <i className="fa-solid fa-xmark fs-5"></i>
          </button>
        </Link>

        <div className="sidebar-nav">
          {hasPerm('dashboard_view') && (
            <NavLink to="/" end className={navCls}>
              <i className="fa-solid fa-gauge-high text-info"></i>
              <span>Dashboard</span>
            </NavLink>
          )}

          {(hasPerm('users_view') || hasPerm('roles_management')) && (
            <SidebarDropdown
              label="Users & Access"
              icon="fa-solid fa-users text-info"
              isOpen={openGroups.overview}
              hasActive={isOverviewRoute}
              onToggle={() => toggleGroup('overview')}
            >
              {hasPerm('users_view') && (
                <>
                  <NavLink to="/users" className={navCls}>
                    <i className="fa-solid fa-users"></i>
                    <span>Users</span>
                  </NavLink>
                  <NavLink to="/ledger" className={navCls}>
                    <i className="fa-solid fa-file-invoice-dollar text-success"></i>
                    <span>Player Ledger</span>
                  </NavLink>
                </>
              )}
              {hasPerm('roles_management') && (
                <NavLink to="/roles" className={navCls}>
                  <i className="fa-solid fa-user-shield text-warning"></i>
                  <span>Roles &amp; Staff</span>
                </NavLink>
              )}
            </SidebarDropdown>
          )}

          {(hasPerm('deposits_view') ||
            hasPerm('withdrawals_view') ||
            hasPerm('daily_transactions') ||
            hasPerm('payment_settings') ||
            hasPerm('bets_view')) && (
            <SidebarDropdown
              label="Payment & Bets"
              icon="fa-solid fa-money-bill-transfer text-warning"
              isOpen={openGroups.payments}
              hasActive={isPaymentsRoute}
              onToggle={() => toggleGroup('payments')}
              badge={
                totalPendingPayments > 0 ? <span className="sidebar-badge">{totalPendingPayments}</span> : null
              }
            >
              {hasPerm('deposits_view') && (
                <NavLink to="/payments/deposits" className={navCls}>
                  <i className="fa-solid fa-money-bill-transfer"></i>
                  <span>Deposit Request</span>
                  {counts.pending_deposits > 0 && <span className="sidebar-badge">{counts.pending_deposits}</span>}
                </NavLink>
              )}
              {hasPerm('withdrawals_view') && (
                <NavLink to="/payments/withdrawals" className={navCls}>
                  <i className="fa-solid fa-arrow-up-from-bracket"></i>
                  <span>Withdraw request</span>
                  {counts.pending_withdrawals > 0 && (
                    <span className="sidebar-badge" style={{ background: '#f59e0b', color: '#000' }}>
                      {counts.pending_withdrawals}
                    </span>
                  )}
                </NavLink>
              )}
              {hasPerm('daily_transactions') && (
                <NavLink to="/payments/daily" className={navCls}>
                  <i className="fa-solid fa-calendar-days text-info"></i>
                  <span>Daily transactions</span>
                </NavLink>
              )}
              {hasPerm('payment_settings') && (
                <NavLink to="/payments/settings" className={navCls}>
                  <i className="fa-solid fa-sliders text-primary"></i>
                  <span>QR,limits &amp; commission</span>
                </NavLink>
              )}
              {hasPerm('bets_view') && (
                <NavLink to="/bets" className={navCls}>
                  <i className="fa-solid fa-receipt text-warning"></i>
                  <span>All bets</span>
                </NavLink>
              )}
            </SidebarDropdown>
          )}

          {gameItems.length > 0 && (
            <SidebarDropdown
              label="Game Controls"
              icon="fa-solid fa-gamepad text-info"
              isOpen={openGroups.games}
              hasActive={isGamesRoute}
              onToggle={() => toggleGroup('games')}
            >
              {gameItems.map((g) => {
                const active = gameStatuses[g.gameKey] !== false;
                return (
                  <NavLink key={g.to} to={g.to} className={navCls}>
                    <i className={g.icon}></i>
                    <span>{g.label}</span>
                    {!active ? (
                      <span className="sidebar-badge" style={{ background: '#64748b' }}>
                        OFF
                      </span>
                    ) : g.activeCount > 0 ? (
                      <span
                        className="sidebar-badge"
                        style={{ background: g.gameKey === 'vortex' ? '#06b6d4' : '#10b981', color: '#fff' }}
                      >
                        {g.activeCount}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </SidebarDropdown>
          )}

          {winnerItems.length > 0 && (
            <SidebarDropdown
              label="Winner Lists"
              icon="fa-solid fa-trophy text-warning"
              isOpen={openGroups.winners}
              hasActive={isWinnersRoute}
              onToggle={() => toggleGroup('winners')}
            >
              {winnerItems.map((w) => (
                <NavLink key={w.to} to={w.to} className={navCls}>
                  <i className={w.icon}></i>
                  <span>{w.label}</span>
                </NavLink>
              ))}
            </SidebarDropdown>
          )}

          <div className="nav-section-title">Support and System</div>
          {hasPerm('support_settings') && (
            <NavLink to="/support" className={navCls}>
              <i className="fa-solid fa-headset text-success"></i>
              <span>Support Contacts</span>
            </NavLink>
          )}
          <a href={PLAYER_URL} target="_blank" rel="noreferrer" className="sidebar-link">
            <i className="fa-solid fa-arrow-up-right-from-square"></i>
            <span>View Live Game</span>
          </a>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            onClick={async () => {
              const confirmed = await swalConfirm({
                title: 'Logout Admin Session?',
                text: 'You will be signed out of the S16B Admin Panel.',
                confirmText: 'Yes, Logout',
                confirmVariant: 'danger',
              });
              if (!confirmed) return;
              setSidebarOpen(false);
              await adminFetch('/api/auth/admin/logout', { method: 'POST' }).catch(() => {});
              swalToast('Logged out successfully.', 'info');
              onLogout?.();
            }}
            className="btn btn-outline-danger w-100 rounded-0 fw-bold btn-sm py-2"
          >
            <i className="fa-solid fa-right-from-bracket me-2"></i> Logout
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn btn-outline-secondary btn-sm d-lg-none"
              aria-label="Open menu"
            >
              <i className="fa-solid fa-bars"></i>
            </button>
            <div>
              <h5 className="mb-0 fw-bold text-dark">{pageTitle}</h5>
              <small className="text-muted">
                Welcome, {adminUser?.name} ({adminUser?.admin_role?.name || 'Super Administrator'})
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill fw-bold d-none sm:inline-block d-sm-inline-block">
              <i className="fa-regular fa-clock me-1"></i> {istClock} IST
            </span>
            <a href={PLAYER_URL} className="btn btn-sm btn-outline-secondary rounded-0 px-3 fw-bold" target="_blank" rel="noreferrer">
              <i className="fa-solid fa-gamepad me-1"></i> Live Portal
            </a>
            <button
              type="button"
              onClick={async () => {
                const confirmed = await swalConfirm({
                  title: 'Logout Admin Session?',
                  text: 'You will be signed out of the S16B Admin Panel.',
                  confirmText: 'Yes, Logout',
                  confirmVariant: 'danger',
                });
                if (!confirmed) return;
                await adminFetch('/api/auth/admin/logout', { method: 'POST' }).catch(() => {});
                swalToast('Logged out successfully.', 'info');
                onLogout?.();
              }}
              className="btn btn-sm btn-outline-danger rounded-0 px-3 fw-bold d-lg-none"
            >
              <i className="fa-solid fa-right-from-bracket me-1"></i> Logout
            </button>
          </div>
        </header>

        <main key={location.pathname} className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
