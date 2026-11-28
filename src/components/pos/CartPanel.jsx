import React, { useMemo, useState } from 'react';
import * as Select from '@radix-ui/react-select';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ChevronDown,
  Check,
  Receipt,
  User,
  CreditCard,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateCartTotals, formatCurrency } from '../../utils/calculations';
import EmptyState from '../ui/EmptyState';

const PAYMENT_MODES = ['Cash', 'UPI', 'Card'];

export default function CartPanel({ onCheckoutSuccess }) {
  const {
    cart,
    products,
    storeProfile,
    updateCartQty,
    removeFromCart,
    clearCart,
    checkoutSale,
  } = useStore();

  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [discountInput, setDiscountInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const stockLookup = useMemo(
    () => new Map(products.map((p) => [p.id, Number(p.stockQuantity)])),
    [products]
  );

  const parsedDiscount = Math.max(0, Number(discountInput) || 0);
  const totals = useMemo(
    () => calculateCartTotals(cart, parsedDiscount),
    [cart, parsedDiscount]
  );

  const handleCheckout = (e) => {
    e.preventDefault();
    const order = checkoutSale({
      customerName,
      paymentMethod,
      discountAmount: parsedDiscount,
    });
    if (order) {
      setCustomerName('Walk-in Customer');
      setDiscountInput('0');
      onCheckoutSuccess(order);
    }
  };

  return (
    <aside
      aria-label="Current bill and checkout"
      className="bg-card border border-borderc rounded-xl shadow-sm flex flex-col lg:sticky lg:top-20"
    >
      {/* Cart Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-borderc">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-base font-bold text-maintext">Active Bill</h2>
          <span className="rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold text-maintext font-tabular">
            {cart.reduce((sum, item) => sum + item.quantity, 0)} items
          </span>
        </div>

        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-mutedtext hover:text-[var(--badge-danger-text)] transition-colors"
          >
            Clear Cart
          </button>
        )}
      </div>

      {/* Cart Line Items */}
      <div className="p-4 max-h-[340px] overflow-y-auto space-y-2.5">
        {cart.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Click any in-stock product card on the left to add items to this invoice."
          />
        ) : (
          cart.map((item) => {
            const availableStock = stockLookup.get(item.id) ?? item.stockQuantity;
            const lineAmount = item.sellingPrice * item.quantity;

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-borderc bg-subtle/60 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-maintext truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-mutedtext font-tabular">
                    {formatCurrency(item.sellingPrice, storeProfile.currency)} &times;{' '}
                    {item.quantity} &middot; GST {item.taxPercent}%
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, item.quantity - 1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-borderc bg-card text-maintext hover:bg-appbg transition-colors"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="w-7 text-center text-xs font-bold text-maintext font-tabular">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={item.quantity >= availableStock}
                    onClick={() => updateCartQty(item.id, item.quantity + 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-borderc bg-card text-maintext hover:bg-appbg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="text-right shrink-0 min-w-[74px]">
                  <p className="text-sm font-bold text-maintext font-tabular">
                    {formatCurrency(lineAmount, storeProfile.currency)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-mutedtext hover:text-[var(--badge-danger-text)]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Checkout Details Form */}
      <form onSubmit={handleCheckout} className="border-t border-borderc p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="pos-customer-name"
              className="flex items-center gap-1.5 text-xs font-semibold text-mutedtext mb-1.5"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              Customer Name
            </label>
            <input
              id="pos-customer-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Walk-in Customer"
              className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pos-payment-mode"
              className="flex items-center gap-1.5 text-xs font-semibold text-mutedtext mb-1.5"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              Payment Mode
            </label>
            <Select.Root value={paymentMethod} onValueChange={setPaymentMethod}>
              <Select.Trigger
                id="pos-payment-mode"
                aria-label="Payment mode"
                className="flex w-full items-center justify-between rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
              >
                <Select.Value />
                <Select.Icon>
                  <ChevronDown className="h-4 w-4 text-mutedtext" aria-hidden="true" />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Content
                  position="popper"
                  sideOffset={4}
                  className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-borderc bg-card shadow-lg"
                >
                  <Select.Viewport className="p-1">
                    {PAYMENT_MODES.map((mode) => (
                      <Select.Item
                        key={mode}
                        value={mode}
                        className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-3 py-2 text-sm text-maintext outline-none data-[highlighted]:bg-subtle data-[state=checked]:font-semibold"
                      >
                        <Select.ItemText>{mode}</Select.ItemText>
                        <Select.ItemIndicator>
                          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
                        </Select.ItemIndicator>
                      </Select.Item>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </div>
        </div>

        {/* Discount Input */}
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="pos-discount-input"
            className="text-xs font-semibold text-mutedtext"
          >
            Discount ({storeProfile.currency})
          </label>
          <input
            id="pos-discount-input"
            type="number"
            min="0"
            step="1"
            max={totals.subtotal || undefined}
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            className="w-32 rounded-lg border border-borderc bg-subtle px-3 py-1.5 text-right text-sm font-medium text-maintext font-tabular focus:border-primary focus:outline-none"
          />
        </div>

        {/* Totals Summary */}
        <dl className="space-y-1.5 rounded-lg bg-subtle p-3.5 text-sm border border-borderc/60">
          <div className="flex justify-between text-mutedtext">
            <dt>Subtotal</dt>
            <dd className="font-tabular text-maintext">
              {formatCurrency(totals.subtotal, storeProfile.currency)}
            </dd>
          </div>
          <div className="flex justify-between text-mutedtext">
            <dt>Discount</dt>
            <dd className="font-tabular text-maintext">
              -{formatCurrency(totals.discountAmount, storeProfile.currency)}
            </dd>
          </div>
          <div className="flex justify-between text-mutedtext">
            <dt>GST (Calculated)</dt>
            <dd className="font-tabular text-maintext">
              {formatCurrency(totals.taxAmount, storeProfile.currency)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-borderc pt-2 text-base font-bold text-maintext">
            <dt>Grand Total</dt>
            <dd className="font-tabular text-primary">
              {formatCurrency(totals.grandTotal, storeProfile.currency)}
            </dd>
          </div>
        </dl>

        <button
          type="submit"
          disabled={cart.length === 0}
          className="rf-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-contrast hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
        >
          <Receipt className="h-4 w-4" aria-hidden="true" />
          Complete Sale &amp; Generate Receipt
        </button>
      </form>
    </aside>
  );
}
