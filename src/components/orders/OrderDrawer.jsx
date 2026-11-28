import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  X,
  Download,
  Printer,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/calculations';
import { generateInvoicePdf } from '../../utils/pdfExport';

export default function OrderDrawer({ order, open, onClose }) {
  const { storeProfile, processRefund } = useStore();
  const [confirmRefund, setConfirmRefund] = useState(false);

  if (!order) return null;

  const isRefunded = order.status === 'REFUNDED';
  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handleConfirmRefund = () => {
    processRefund(order.id);
    setConfirmRefund(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setConfirmRefund(false);
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] no-print" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card border-l border-borderc text-maintext shadow-2xl flex flex-col focus:outline-none">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-borderc px-5 py-4 no-print">
            <div>
              <Dialog.Title className="text-base font-bold text-maintext font-mono">
                {order.id}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-mutedtext mt-0.5">
                {formattedDate}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close order details drawer"
                className="rounded-lg p-1.5 text-mutedtext hover:bg-subtle hover:text-maintext transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          {/* Scrollable Receipt Details */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div id="printable-receipt" className="space-y-4">
              {/* Store & Status Banner */}
              <div className="flex items-center justify-between rounded-xl border border-borderc bg-subtle p-4">
                <div>
                  <p className="text-xs text-mutedtext">Customer</p>
                  <p className="text-sm font-bold text-maintext">{order.customerName}</p>
                  <p className="text-xs text-mutedtext mt-0.5">
                    Paid via {order.paymentMethod}
                  </p>
                </div>

                {isRefunded ? (
                  <span className="rf-badge inline-flex items-center gap-1.5 rounded-full bg-[var(--badge-danger-bg)] px-3 py-1 text-xs font-bold text-[var(--badge-danger-text)]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    REFUNDED
                  </span>
                ) : (
                  <span className="rf-badge inline-flex items-center gap-1.5 rounded-full bg-[var(--badge-success-bg)] px-3 py-1 text-xs font-bold text-[var(--badge-success-text)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    COMPLETED
                  </span>
                )}
              </div>

              {/* Itemized List */}
              <div className="rounded-xl border border-borderc bg-card overflow-hidden">
                <div className="bg-subtle px-4 py-2.5 border-b border-borderc">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-mutedtext">
                    Itemized Breakdown ({order.items?.length || 0})
                  </h2>
                </div>
                <ul className="divide-y divide-borderc/60">
                  {(order.items || []).map((item, idx) => (
                    <li
                      key={`${item.productId || item.sku}-${idx}`}
                      className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-maintext">{item.name}</p>
                        <p className="text-xs text-mutedtext font-tabular">
                          {item.quantity} &times;{' '}
                          {formatCurrency(item.unitPrice, storeProfile.currency)} &middot; GST{' '}
                          {item.taxPercent}%
                        </p>
                      </div>
                      <span className="font-bold text-maintext font-tabular shrink-0">
                        {formatCurrency(
                          item.lineTotal ?? item.lineSubtotal,
                          storeProfile.currency
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Financial Summary */}
              <dl className="rounded-xl border border-borderc bg-subtle p-4 space-y-2 text-sm">
                <div className="flex justify-between text-mutedtext">
                  <dt>Subtotal</dt>
                  <dd className="font-tabular text-maintext">
                    {formatCurrency(order.subtotal, storeProfile.currency)}
                  </dd>
                </div>
                {Number(order.discountAmount) > 0 && (
                  <div className="flex justify-between text-mutedtext">
                    <dt>Discount</dt>
                    <dd className="font-tabular text-maintext">
                      -{formatCurrency(order.discountAmount, storeProfile.currency)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between text-mutedtext">
                  <dt>GST Tax</dt>
                  <dd className="font-tabular text-maintext">
                    {formatCurrency(order.taxAmount, storeProfile.currency)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-borderc pt-2.5 text-base font-bold text-maintext">
                  <dt>Grand Total</dt>
                  <dd className="font-tabular text-primary">
                    {formatCurrency(order.grandTotal, storeProfile.currency)}
                  </dd>
                </div>
                <div className="flex justify-between text-xs text-mutedtext pt-1">
                  <dt>Estimated Net Profit</dt>
                  <dd className="font-tabular font-semibold text-maintext">
                    {isRefunded
                      ? formatCurrency(0, storeProfile.currency)
                      : formatCurrency(order.netProfit, storeProfile.currency)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Refund Confirmation Box */}
            {!isRefunded && confirmRefund && (
              <div
                role="alert"
                className="rounded-xl border border-red-400/50 bg-[var(--badge-danger-bg)] p-4 space-y-3 no-print"
              >
                <p className="text-xs font-semibold text-[var(--badge-danger-text)]">
                  Refund {order.id} and restore all item quantities back into inventory?
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRefund(false)}
                    className="rounded-lg border border-borderc bg-card px-3 py-1.5 text-xs font-semibold text-maintext hover:bg-subtle"
                  >
                    Keep Order
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRefund}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Refund
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Drawer Footer Actions */}
          <div className="border-t border-borderc p-4 space-y-2.5 no-print">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-borderc bg-subtle px-3 py-2.5 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print
              </button>
              <button
                type="button"
                onClick={() => generateInvoicePdf(order, storeProfile)}
                className="rf-btn-primary inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-primary-contrast hover:bg-primary-hover transition-colors"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download PDF
              </button>
            </div>

            {!isRefunded && !confirmRefund && (
              <button
                type="button"
                onClick={() => setConfirmRefund(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--badge-danger-text)]/40 bg-[var(--badge-danger-bg)] px-3 py-2.5 text-xs font-bold text-[var(--badge-danger-text)] hover:opacity-90 transition-opacity"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Process Refund &amp; Restock Inventory
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
