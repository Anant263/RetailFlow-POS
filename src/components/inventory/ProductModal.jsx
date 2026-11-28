import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Save } from 'lucide-react';
import { calculateProfitMarginPercent } from '../../utils/calculations';

const DEFAULT_CATEGORIES = [
  'Grains & Pulses',
  'Oils & Ghee',
  'Spices & Condiments',
  'Beverages',
  'Snacks & Biscuits',
  'Personal Care',
];

const EMPTY_FORM = {
  sku: '',
  name: '',
  category: 'Grains & Pulses',
  costPrice: '',
  sellingPrice: '',
  taxPercent: '5',
  stockQuantity: '',
  lowStockThreshold: '10',
};

export default function ProductModal({
  open,
  onClose,
  initialProduct,
  existingSkus,
  currency,
  onSave,
}) {
  const isEditing = Boolean(initialProduct);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initialProduct) {
      setForm({
        sku: initialProduct.sku || '',
        name: initialProduct.name || '',
        category: initialProduct.category || 'Grains & Pulses',
        costPrice: String(initialProduct.costPrice ?? ''),
        sellingPrice: String(initialProduct.sellingPrice ?? ''),
        taxPercent: String(initialProduct.taxPercent ?? '5'),
        stockQuantity: String(initialProduct.stockQuantity ?? ''),
        lowStockThreshold: String(initialProduct.lowStockThreshold ?? '10'),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setErrors({});
  }, [open, initialProduct]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const sku = form.sku.trim();
    const name = form.name.trim();
    const category = form.category.trim();
    const cost = Number(form.costPrice);
    const sell = Number(form.sellingPrice);
    const tax = Number(form.taxPercent);
    const stock = Number(form.stockQuantity);
    const threshold = Number(form.lowStockThreshold);

    if (!sku) nextErrors.sku = 'SKU is required.';
    else if (
      existingSkus.some(
        (existing) =>
          existing.toLowerCase() === sku.toLowerCase() &&
          (!isEditing || existing.toLowerCase() !== initialProduct.sku.toLowerCase())
      )
    ) {
      nextErrors.sku = 'This SKU already exists.';
    }

    if (!name) nextErrors.name = 'Product name is required.';
    if (!category) nextErrors.category = 'Category is required.';
    if (form.costPrice === '' || Number.isNaN(cost) || cost < 0) {
      nextErrors.costPrice = 'Enter a valid non-negative cost price.';
    }
    if (form.sellingPrice === '' || Number.isNaN(sell) || sell <= 0) {
      nextErrors.sellingPrice = 'Selling price must be greater than 0.';
    }
    if (form.taxPercent === '' || Number.isNaN(tax) || tax < 0 || tax > 28) {
      nextErrors.taxPercent = 'GST % must be between 0 and 28.';
    }
    if (form.stockQuantity === '' || Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
      nextErrors.stockQuantity = 'Stock must be a whole number (0 or more).';
    }
    if (
      form.lowStockThreshold === '' ||
      Number.isNaN(threshold) ||
      threshold < 0 ||
      !Number.isInteger(threshold)
    ) {
      nextErrors.lowStockThreshold = 'Threshold must be a whole number.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      category: form.category.trim(),
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      taxPercent: Number(form.taxPercent),
      stockQuantity: Number(form.stockQuantity),
      lowStockThreshold: Number(form.lowStockThreshold),
    });
    onClose();
  };

  const previewMargin = calculateProfitMarginPercent(form.costPrice, form.sellingPrice);

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-borderc bg-card text-maintext shadow-2xl focus:outline-none max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between border-b border-borderc px-6 py-4">
            <Dialog.Title className="text-base font-bold text-maintext">
              {isEditing ? 'Edit Product' : 'Add New Product'}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close product form"
                className="rounded-lg p-1.5 text-mutedtext hover:bg-subtle hover:text-maintext transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <Dialog.Description className="visually-hidden">
            {isEditing
              ? 'Update product pricing, tax, and inventory stock fields.'
              : 'Enter SKU, name, category, pricing, GST, and stock quantity for a new product.'}
          </Dialog.Description>

          <form onSubmit={handleSubmit} noValidate className="overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prod-sku" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  SKU Code *
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  required
                  value={form.sku}
                  onChange={handleChange('sku')}
                  placeholder="e.g. GRN-1005"
                  aria-invalid={Boolean(errors.sku)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-mono text-maintext focus:border-primary focus:outline-none"
                />
                {errors.sku && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">{errors.sku}</p>
                )}
              </div>

              <div>
                <label htmlFor="prod-category" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  Category *
                </label>
                <input
                  id="prod-category"
                  type="text"
                  list="retailflow-categories"
                  required
                  value={form.category}
                  onChange={handleChange('category')}
                  aria-invalid={Boolean(errors.category)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
                />
                <datalist id="retailflow-categories">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {errors.category && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">{errors.category}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="prod-name" className="block text-xs font-semibold text-mutedtext mb-1.5">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={form.name}
                onChange={handleChange('name')}
                placeholder="e.g. Fortune Mustard Oil (1 L)"
                aria-invalid={Boolean(errors.name)}
                className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[var(--badge-danger-text)]">{errors.name}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prod-cost" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  Cost Price ({currency}) *
                </label>
                <input
                  id="prod-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.costPrice}
                  onChange={handleChange('costPrice')}
                  aria-invalid={Boolean(errors.costPrice)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-tabular text-maintext focus:border-primary focus:outline-none"
                />
                {errors.costPrice && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">{errors.costPrice}</p>
                )}
              </div>

              <div>
                <label htmlFor="prod-sell" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  Selling Price ({currency}) *
                </label>
                <input
                  id="prod-sell"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.sellingPrice}
                  onChange={handleChange('sellingPrice')}
                  aria-invalid={Boolean(errors.sellingPrice)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-tabular text-maintext focus:border-primary focus:outline-none"
                />
                {errors.sellingPrice && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">
                    {errors.sellingPrice}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-tax" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  GST % *
                </label>
                <select
                  id="prod-tax"
                  value={form.taxPercent}
                  onChange={handleChange('taxPercent')}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-tabular text-maintext focus:border-primary focus:outline-none"
                >
                  <option value="0">0% (Exempt)</option>
                  <option value="5">5% GST</option>
                  <option value="12">12% GST</option>
                  <option value="18">18% GST</option>
                  <option value="28">28% GST</option>
                </select>
                {errors.taxPercent && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">{errors.taxPercent}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              <div>
                <label htmlFor="prod-stock" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  Stock Quantity *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.stockQuantity}
                  onChange={handleChange('stockQuantity')}
                  aria-invalid={Boolean(errors.stockQuantity)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-tabular text-maintext focus:border-primary focus:outline-none"
                />
                {errors.stockQuantity && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">
                    {errors.stockQuantity}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prod-threshold" className="block text-xs font-semibold text-mutedtext mb-1.5">
                  Low Stock Alert At *
                </label>
                <input
                  id="prod-threshold"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.lowStockThreshold}
                  onChange={handleChange('lowStockThreshold')}
                  aria-invalid={Boolean(errors.lowStockThreshold)}
                  className="w-full rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm font-tabular text-maintext focus:border-primary focus:outline-none"
                />
                {errors.lowStockThreshold && (
                  <p className="mt-1 text-xs text-[var(--badge-danger-text)]">
                    {errors.lowStockThreshold}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-borderc bg-subtle px-3.5 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-mutedtext">
                  Est. Margin
                </p>
                <p className="mt-0.5 text-base font-bold text-primary font-tabular">
                  {previewMargin.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-borderc">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-borderc bg-subtle px-4 py-2 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rf-btn-primary inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-contrast hover:bg-primary-hover transition-colors"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {isEditing ? 'Save Changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
