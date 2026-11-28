import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Printer, Download, X, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency } from '../../utils/calculations';
import { generateInvoicePdf } from '../../utils/pdfExport';

export default function InvoiceModal({ order, open, onClose }) {
  const { storeProfile } = useStore();

  if (!order) return null;

  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] no-print" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-borderc bg-card text-maintext shadow-2xl focus:outline-none max-h-[90vh] flex flex-col">
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-borderc px-5 py-4 no-print">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className="h-5 w-5 text-[var(--badge-success-text)]"
                aria-hidden="true"
              />
              <Dialog.Title className="text-base font-bold text-maintext">
                Invoice Receipt — {order.id}
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close invoice preview"
                className="rounded-lg p-1.5 text-mutedtext hover:bg-subtle hover:text-maintext transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="visually-hidden">
            Tax invoice receipt preview for {order.id} with options to print or download PDF.
          </Dialog.Description>

          {/* Printable Receipt Body */}
          <div className="overflow-y-auto p-5">
            <div
              id="printable-receipt"
              className="rounded-xl border border-borderc bg-subtle/40 p-5 space-y-4 text-sm"
            >
              {/* Store Identity */}
              <div className="text-center border-b border-dashed border-borderc pb-4">
                <h2 className="text-lg font-bold text-maintext">
                  {storeProfile.storeName}
                </h2>
                {storeProfile.address && (
                  <p className="text-xs text-mutedtext mt-0.5">{storeProfile.address}</p>
                )}
                {(storeProfile.phone || storeProfile.gstin) && (
                  <p className="text-xs text-mutedtext mt-0.5">
                    {[
                      storeProfile.phone ? `Phone: ${storeProfile.phone}` : null,
                      storeProfile.gstin ? `GSTIN: ${storeProfile.gstin}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-y-1.5 text-xs">
                <div>
                  <span className="text-mutedtext">Invoice:</span>{' '}
                  <span className="font-mono font-semibold text-maintext">{order.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-mutedtext">Date:</span>{' '}
                  <span className="text-maintext">{formattedDate}</span>
                </div>
                <div>
                  <span className="text-mutedtext">Customer:</span>{' '}
                  <span className="font-medium text-maintext">{order.customerName}</span>
                </div>
                <div className="text-right">
                  <span className="text-mutedtext">Payment:</span>{' '}
                  <span className="font-medium text-maintext">{order.paymentMethod}</span>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="border-y border-dashed border-borderc py-3">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-mutedtext border-b border-borderc/70">
                      <th scope="col" className="pb-2 text-left font-semibold">
                        Item
                      </th>
                      <th scope="col" className="pb-2 text-right font-semibold">
                        Qty
                      </th>
                      <th scope="col" className="pb-2 text-right font-semibold">
                        Rate
                      </th>
                      <th scope="col" className="pb-2 text-right font-semibold">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc/40">
                    {(order.items || []).map((item, idx) => (
                      <tr key={`${item.productId || item.sku}-${idx}`}>
                        <td className="py-2 pr-2">
                          <p className="font-medium text-maintext">{item.name}</p>
                          <p className="text-[11px] text-mutedtext">
                            GST {item.taxPercent}%
                          </p>
                        </td>
                        <td className="py-2 text-right font-tabular text-maintext">
                          {item.quantity}
                        </td>
                        <td className="py-2 text-right font-tabular text-maintext">
                          {formatCurrency(item.unitPrice, storeProfile.currency)}
                        </td>
                        <td className="py-2 text-right font-semibold font-tabular text-maintext">
                          {formatCurrency(
                            item.lineTotal ?? item.lineSubtotal,
                            storeProfile.currency
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <dl className="space-y-1 text-xs">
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
                <div className="flex justify-between border-t border-borderc pt-2 text-sm font-bold text-maintext">
                  <dt>Grand Total</dt>
                  <dd className="font-tabular text-primary">
                    {formatCurrency(order.grandTotal, storeProfile.currency)}
                  </dd>
                </div>
              </dl>

              <p className="text-center text-[11px] text-mutedtext pt-2 border-t border-dashed border-borderc">
                Thank you for shopping at {storeProfile.storeName}!
              </p>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-borderc px-5 py-4 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-borderc bg-subtle px-4 py-2 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => generateInvoicePdf(order, storeProfile)}
              className="rf-btn-primary inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-contrast hover:bg-primary-hover transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
