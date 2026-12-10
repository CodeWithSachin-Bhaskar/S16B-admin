import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import AdminLogin from './components/AdminLogin';
import { AllBetsPage } from './pages/AllBetsPage';
import AviatorPage from './pages/AviatorPage';
import {
  DailyLedgerPage,
  PaymentSettingsPage,
  SupportPage,
} from './pages/DailySettingsSupportPages';
import DashboardPage from './pages/DashboardPage';
import {
  AndarBaharWinnersPage,
  AviatorWinnersPage,
  DragonTigerWinnersPage,
  HorseRacingWinnersPage,
  LotteryWinnersPage,
  MinesWinnersPage,
  TeenPattiWinnersPage,
  VortexWinnersPage,
  WingoWinnersPage,
} from './pages/GameWinnersPages';
import {
  AndarBaharAdminPage,
  MinesAdminPage,
  VortexAdminPage,
} from './pages/InstantGamesAdminPages';
import { LedgerDetailPage, LedgerIndexPage } from './pages/LedgerPages';
import { LotteryAdminPage, WingoAdminPage } from './pages/LotteryWingoPages';
import { DepositsPage, WithdrawalsPage } from './pages/PaymentsQueuePages';
import { RolesPage } from './pages/RolesPage';
import {
  CricketAdminPage,
  DragonTigerAdminPage,
  HorseRacingAdminPage,
  RouletteAdminPage,
  TeenPattiAdminPage,
} from './pages/TableRacingGamesAdminPages';
import { UsersPage } from './pages/UsersPage';
import { adminFetch, getAdminToken, setAdminToken } from './utils/api';

export default function App() {
  const [adminUser, setAdminUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [gameStatuses, setGameStatuses] = useState({});

  const syncGameStatuses = () => {
    adminFetch('/api/auth/config').then(({ ok, data }) => {
      if (ok && data?.success && data.game_statuses) {
        setGameStatuses(data.game_statuses);
      }
    });
  };

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setChecking(false);
      return;
    }
    adminFetch('/api/auth/me')
      .then(({ ok, status, data }) => {
        if (ok && data.success && (data.user?.role === 'admin' || data.user?.admin_role)) {
          setAdminUser(data.user);
          syncGameStatuses();
        } else if (status === 401 || status === 403 || (ok && data.success)) {
          setAdminToken('');
        }
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-dark text-light">
        <div className="text-center">
          <span className="spinner-border spinner-border-sm text-primary me-2"></span>
          <span className="fw-semibold small">Loading S16B Admin Panel...</span>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <AdminLogin
        onLogin={(user) => {
          setAdminUser(user);
          syncGameStatuses();
        }}
      />
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <AdminLayout
              adminUser={adminUser}
              gameStatuses={gameStatuses}
              onLogout={() => {
                setAdminToken('');
                setAdminUser(null);
                setGameStatuses({});
                if (window.location.pathname !== '/') {
                  window.history.replaceState(null, '', '/');
                }
              }}
            />
          }
        >
          <Route path="/" element={<DashboardPage onStatusesChange={setGameStatuses} />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/ledger" element={<LedgerIndexPage />} />
          <Route path="/ledger/:id" element={<LedgerDetailPage />} />
          <Route path="/roles" element={<RolesPage />} />
          <Route path="/payments/deposits" element={<DepositsPage />} />
          <Route path="/payments/withdrawals" element={<WithdrawalsPage />} />
          <Route path="/payments/daily" element={<DailyLedgerPage />} />
          <Route path="/payments/settings" element={<PaymentSettingsPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/bets" element={<AllBetsPage />} />
          <Route path="/aviator" element={<AviatorPage onStatusesChange={setGameStatuses} />} />
          <Route path="/results" element={<LotteryAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/wingo" element={<WingoAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/andar-bahar" element={<AndarBaharAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/mines" element={<MinesAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/vortex" element={<VortexAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/teen-patti" element={<TeenPattiAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/dragon-tiger" element={<DragonTigerAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/roulette" element={<RouletteAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/horse-racing" element={<HorseRacingAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/sports/cricket" element={<CricketAdminPage onStatusesChange={setGameStatuses} />} />
          <Route path="/winners/lottery" element={<LotteryWinnersPage />} />
          <Route path="/winners/wingo" element={<WingoWinnersPage />} />
          <Route path="/winners/andar-bahar" element={<AndarBaharWinnersPage />} />
          <Route path="/winners/aviator" element={<AviatorWinnersPage />} />
          <Route path="/winners/mines" element={<MinesWinnersPage />} />
          <Route path="/winners/vortex" element={<VortexWinnersPage />} />
          <Route path="/winners/teen-patti" element={<TeenPattiWinnersPage />} />
          <Route path="/winners/dragon-tiger" element={<DragonTigerWinnersPage />} />
          <Route path="/winners/horse-racing" element={<HorseRacingWinnersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
