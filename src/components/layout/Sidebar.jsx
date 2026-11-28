import React from 'react';
import { NavLink } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  ReceiptText,
  Settings,
  Store,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pos', label: 'POS Terminal', icon: ShoppingCart },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/orders', label: 'Orders & Returns', icon: ReceiptText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function SidebarContent({ onNavigate }) {
  const { storeProfile, products } = useStore();
  const lowStockCount = products.filter(
    (p) => Number(p.stockQuantity) <= Number(p.lowStockThreshold)
  ).length;

  return (
    <div className="flex h-full flex-col bg-sidebar text-white select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#91B9A3] text-[#151D1B] shadow-sm">
          <Store className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tracking-tight text-white leading-tight">
            RetailFlow
          </p>
          <p className="text-xs text-white/70 truncate" title={storeProfile.storeName}>
            {storeProfile.storeName}
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.to === '/inventory' && lowStockCount > 0 && (
                <span
                  className="inline-flex items-center justify-center rounded-full bg-[#91B9A3] px-2 py-0.5 text-[11px] font-bold text-[#151D1B] font-tabular"
                  aria-label={`${lowStockCount} low stock items`}
                >
                  {lowStockCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="px-5 py-4 border-t border-white/10 text-xs text-white/70 space-y-1">
        <p className="font-medium text-white/90 truncate">Offline-First Mode</p>
        <p className="truncate">Saved locally in browser</p>
      </div>
    </div>
  );
}

export default function Sidebar({ mobileOpen, onMobileClose }) {
  return (
    <>
      {/* Persistent Desktop Navigation Rail */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={(open) => !open && onMobileClose()}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] lg:hidden" />
          <Dialog.Content
            aria-label="Navigation menu"
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-sidebar shadow-2xl focus:outline-none lg:hidden"
          >
            <Dialog.Title className="visually-hidden">Navigation Menu</Dialog.Title>
            <Dialog.Description className="visually-hidden">
              Switch between Dashboard, POS Terminal, Inventory, Orders, and Settings.
            </Dialog.Description>
            <button
              type="button"
              onClick={onMobileClose}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={onMobileClose} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
