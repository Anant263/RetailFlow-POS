import React from 'react';
import * as RadixToast from '@radix-ui/react-toast';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const VARIANT_META = {
  success: {
    icon: CheckCircle2,
    border: 'border-l-4 border-l-[var(--color-primary)]',
    iconColor: 'text-[var(--badge-success-text)]',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-l-4 border-l-amber-500',
    iconColor: 'text-[var(--badge-warn-text)]',
  },
  error: {
    icon: AlertCircle,
    border: 'border-l-4 border-l-red-500',
    iconColor: 'text-[var(--badge-danger-text)]',
  },
  info: {
    icon: Info,
    border: 'border-l-4 border-l-[var(--color-primary)]',
    iconColor: 'text-[var(--color-primary)]',
  },
};

export default function ToastViewport() {
  const { toasts, dismissToast } = useStore();

  return (
    <RadixToast.Provider swipeDirection="right" duration={4000}>
      {toasts.map((toast) => {
        const meta = VARIANT_META[toast.variant] || VARIANT_META.success;
        const Icon = meta.icon;

        return (
          <RadixToast.Root
            key={toast.id}
            open
            onOpenChange={(open) => {
              if (!open) dismissToast(toast.id);
            }}
            className={`rf-toast-root bg-card border border-borderc ${meta.border} rounded-xl p-4 shadow-lg flex items-start gap-3 text-maintext`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${meta.iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <RadixToast.Title className="text-sm font-semibold text-maintext">
                {toast.title}
              </RadixToast.Title>
              {toast.description && (
                <RadixToast.Description className="mt-0.5 text-xs text-mutedtext">
                  {toast.description}
                </RadixToast.Description>
              )}
            </div>
            <RadixToast.Close
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-mutedtext hover:text-maintext hover:bg-subtle transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </RadixToast.Close>
          </RadixToast.Root>
        );
      })}
      <RadixToast.Viewport className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm outline-none no-print" />
    </RadixToast.Provider>
  );
}
