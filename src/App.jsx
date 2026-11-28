import React, { useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import {
  ThemeProvider as MuiThemeProvider,
  createTheme,
} from '@mui/material/styles';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import ToastViewport from './components/ui/Toast';
import AuthModal from './components/auth/AuthModal';
import Dashboard from './pages/Dashboard';
import PosTerminal from './pages/PosTerminal';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';
import Settings from './pages/Settings';

const ROUTE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Real-time store revenue, profit margins & stock alerts',
  },
  '/pos': {
    title: 'POS Terminal',
    subtitle: 'Fast billing, GST calculation & instant receipt generation',
  },
  '/inventory': {
    title: 'Inventory Management',
    subtitle: 'Stock levels, profit margins, SKU catalog & CSV export',
  },
  '/orders': {
    title: 'Orders & Returns',
    subtitle: 'Invoice ledger, PDF reprints & atomic inventory refunds',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Store profile, theme preferences & local backup management',
  },
};

function AppShell() {
  const { isDark } = useTheme();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDark ? 'dark' : 'light',
          primary: {
            main: isDark ? '#91B9A3' : '#476B59',
          },
          background: {
            default: isDark ? '#151D1B' : '#E6E9E7',
            paper: isDark ? '#202B27' : '#FFFFFF',
          },
          text: {
            primary: isDark ? '#E1E8E4' : '#253B36',
            secondary: isDark ? '#A0B1A8' : '#718078',
          },
        },
        typography: {
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        },
      }),
    [isDark]
  );

  const currentMeta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  useEffect(() => {
    document.title = `${currentMeta.title} | RetailFlow`;
  }, [currentMeta.title]);

  return (
    <MuiThemeProvider theme={muiTheme}>
      <div className="min-h-screen flex bg-appbg text-maintext">
        <a
          href="#main-content"
          className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-primary-contrast"
        >
          Skip to main content
        </a>

        <Sidebar
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <Header
            title={currentMeta.title}
            subtitle={currentMeta.subtitle}
            showPosShortcut={location.pathname === '/pos'}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onOpenAuthModal={() => setAuthModalOpen(true)}
          />

          <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 focus:outline-none">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/pos" element={<PosTerminal />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />

        <ToastViewport />
      </div>
    </MuiThemeProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <StoreProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </StoreProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
