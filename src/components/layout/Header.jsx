import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Keyboard,
  Store,
  ChevronDown,
  Settings,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function Header({
  title,
  subtitle,
  onOpenMobileNav,
  onOpenAuthModal,
  showPosShortcut = false,
}) {
  const { isDark, toggleTheme } = useTheme();
  const { storeProfile, notify } = useStore();
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setAvatarError(false);
  }, [currentUser?.picture]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleSignOut = () => {
    setMenuOpen(false);
    logout();
    notify('Signed out', 'Switched back to Demo Mode. Your store data remains saved.');
  };

  const displayName = currentUser?.name || currentUser?.fullName || '';
  const showAvatarImg = Boolean(currentUser?.picture && !avatarError);

  return (
    <header className="sticky top-0 z-30 bg-card/95 backdrop-blur border-b border-borderc px-4 sm:px-6 py-3.5 no-print">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-borderc bg-subtle p-2 text-maintext hover:bg-appbg transition-colors min-h-[40px] min-w-[40px]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-maintext truncate">
              {title}
            </h1>
            <p className="text-xs text-mutedtext truncate">
              {subtitle || storeProfile.storeName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {showPosShortcut && (
            <div className="hidden xl:flex items-center gap-1.5 rounded-lg border border-borderc bg-subtle px-2.5 py-1.5 text-xs text-mutedtext">
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Press</span>
              <kbd className="rounded bg-card border border-borderc px-1.5 py-0.5 font-mono text-[11px] font-semibold text-maintext">
                /
              </kbd>
              <span>to search</span>
            </div>
          )}

          {/* Auth / Workspace Controls */}
          {!currentUser ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-borderc bg-subtle px-2.5 py-1 text-[11px] font-semibold text-mutedtext">
                <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                Demo Mode
              </span>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="rf-btn-primary inline-flex items-center gap-2 rounded-lg bg-primary px-3 sm:px-3.5 py-2 text-xs font-bold text-primary-contrast hover:bg-primary-hover transition-colors min-h-[40px] shadow-sm"
              >
                <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Start With Your Store Data</span>
                <span className="md:hidden">My Store</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span
                title={storeProfile.storeName}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-borderc bg-subtle px-3 py-1 text-xs font-semibold text-maintext max-w-[200px] truncate"
              >
                <Store className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{storeProfile.storeName}</span>
              </span>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="User profile menu"
                  className="inline-flex items-center gap-2 rounded-lg border border-borderc bg-subtle px-2.5 py-1.5 text-xs font-semibold text-maintext hover:bg-appbg transition-colors min-h-[40px]"
                >
                  {showAvatarImg ? (
                    <img
                      src={currentUser.picture}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="h-6 w-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-contrast"
                    >
                      {getInitials(displayName, currentUser.email)}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-mutedtext" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Account options"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-borderc bg-card shadow-xl z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-borderc bg-subtle/50 flex items-center gap-3">
                      {showAvatarImg ? (
                        <img
                          src={currentUser.picture}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarError(true)}
                          className="h-9 w-9 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-contrast"
                        >
                          {getInitials(displayName, currentUser.email)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-maintext truncate">
                          {displayName}
                        </p>
                        <p className="text-xs text-mutedtext truncate">
                          {currentUser.email}
                        </p>
                      </div>
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-maintext hover:bg-subtle transition-colors text-left"
                      >
                        <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
                        Store Settings
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--badge-danger-text)] hover:bg-[var(--badge-danger-bg)] transition-colors text-left"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={isDark}
            className="inline-flex items-center gap-2 rounded-lg border border-borderc bg-subtle px-3 py-2 text-xs font-semibold text-maintext hover:bg-appbg transition-colors min-h-[40px]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span className="hidden xl:inline">Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="hidden xl:inline">Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
