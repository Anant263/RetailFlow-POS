import React, { useEffect, useRef, useState } from 'react';
import * as Switch from '@radix-ui/react-switch';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Store,
  Save,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';

export default function Settings() {
  const {
    isGuestMode,
    storeProfile,
    updateStoreProfile,
    exportBackupJson,
    importBackupJson,
    resetToDemoData,
  } = useStore();
  const { isDark, preference, systemTheme, setTheme, toggleTheme } = useTheme();

  const [profileForm, setProfileForm] = useState(storeProfile);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setProfileForm(storeProfile);
  }, [storeProfile]);

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateStoreProfile({
      storeName: profileForm.storeName.trim() || 'RetailFlow Store',
      address: profileForm.address.trim(),
      phone: profileForm.phone.trim(),
      gstin: profileForm.gstin.trim().toUpperCase(),
      currency: profileForm.currency.trim() || '₹',
    });
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `retailflow-backup-${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      importBackupJson(String(event.target?.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Store Profile Section */}
      <section className="bg-card border border-borderc rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <Store className="h-5 w-5 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-maintext">Store Profile &amp; Tax Identity</h2>
            <p className="text-xs text-mutedtext">
              Updates live across navigation headers, printed receipts, and PDF invoices
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="store-name" className="block text-xs font-semibold text-mutedtext mb-1.5">
                Store Name
              </label>
              <input
                id="store-name"
                type="text"
                required
                value={profileForm.storeName}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, storeName: e.target.value }))
                }
                className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="store-phone" className="block text-xs font-semibold text-mutedtext mb-1.5">
                Phone Number
              </label>
              <input
                id="store-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="store-address" className="block text-xs font-semibold text-mutedtext mb-1.5">
              Store Address
            </label>
            <input
              id="store-address"
              type="text"
              value={profileForm.address}
              placeholder="Enter store address (optional)"
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, address: e.target.value }))
              }
              className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="store-gstin" className="block text-xs font-semibold text-mutedtext mb-1.5">
                GSTIN / Tax ID
              </label>
              <input
                id="store-gstin"
                type="text"
                value={profileForm.gstin}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, gstin: e.target.value }))
                }
                className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-sm font-mono text-maintext focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="store-currency" className="block text-xs font-semibold text-mutedtext mb-1.5">
                Currency Symbol
              </label>
              <select
                id="store-currency"
                value={profileForm.currency}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, currency: e.target.value }))
                }
                className="w-full rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
              >
                <option value="₹">₹ (Indian Rupee)</option>
                <option value="$">$ (US Dollar)</option>
                <option value="€">€ (Euro)</option>
                <option value="£">£ (British Pound)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="rf-btn-primary inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-primary-contrast hover:bg-primary-hover transition-colors"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Store Profile
            </button>
          </div>
        </form>
      </section>

      {/* Appearance Section */}
      <section className="bg-card border border-borderc rounded-xl p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-maintext">Appearance &amp; Theme</h2>
            <p className="text-xs text-mutedtext">
              Switch between Light and Dark mode or follow your system preference
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="settings-dark-switch"
              className="text-xs font-semibold text-maintext cursor-pointer"
            >
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </label>
            <Switch.Root
              id="settings-dark-switch"
              checked={isDark}
              onCheckedChange={toggleTheme}
              aria-label="Toggle dark mode"
              className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-borderc bg-subtle transition-colors data-[state=checked]:bg-primary"
            >
              <Switch.Thumb className="pointer-events-none block h-4 w-4 translate-x-1 rounded-full bg-maintext data-[state=checked]:bg-primary-contrast shadow transition-transform data-[state=checked]:translate-x-6" />
            </Switch.Root>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Color scheme preference">
          {[
            { id: 'light', label: 'Light Mode', icon: Sun, desc: 'Crisp sage & white surfaces' },
            { id: 'dark', label: 'Dark Mode', icon: Moon, desc: 'Low-glare forest slate' },
            {
              id: 'system',
              label: `System (${systemTheme})`,
              icon: Monitor,
              desc: 'Matches OS appearance',
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(opt.id)}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-primary bg-subtle ring-1 ring-primary'
                    : 'border-borderc bg-card hover:bg-subtle/60'
                }`}
              >
                <Icon
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    active ? 'text-primary' : 'text-mutedtext'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-maintext">{opt.label}</p>
                  <p className="text-[11px] text-mutedtext mt-0.5">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Data Management Section */}
      <section className="bg-card border border-borderc rounded-xl p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-maintext">Data Backup &amp; Recovery</h2>
          <p className="text-xs text-mutedtext">
            All RetailFlow data is stored locally in your browser. Export a JSON snapshot anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-borderc bg-subtle px-4 py-2.5 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON Backup
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import JSON backup file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-borderc bg-subtle px-4 py-2.5 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import JSON Backup
          </button>

          <button
            type="button"
            onClick={() => setResetDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--badge-danger-text)]/40 bg-[var(--badge-danger-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--badge-danger-text)] hover:opacity-90 transition-opacity ml-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {isGuestMode ? 'Reset to Demo Data' : 'Clear Store Data'}
          </button>
        </div>
      </section>

      {/* Reset Confirmation Modal */}
      <Dialog.Root open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-borderc bg-card p-6 text-maintext shadow-2xl focus:outline-none">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--badge-warn-bg)] text-[var(--badge-warn-text)]">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <Dialog.Title className="text-base font-bold text-maintext">
                  {isGuestMode ? 'Reset to Demo Data?' : 'Clear Store Data?'}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-mutedtext">
                  {isGuestMode
                    ? 'This will replace all current products, orders, and store profile settings in localStorage with the original 20 products and 12 sample orders.'
                    : 'This will remove all products and orders in your active store workspace while keeping your account and store profile.'}
                </Dialog.Description>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-borderc bg-subtle px-4 py-2 text-xs font-semibold text-maintext hover:bg-appbg"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => {
                  resetToDemoData();
                  setResetDialogOpen(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Reset
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
