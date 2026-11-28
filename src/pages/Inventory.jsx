import React, { useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Download, Search, X, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  calculateProfitMarginPercent,
  getStockStatus,
} from '../utils/calculations';
import { exportInventoryToCsv } from '../utils/csvExport';
import ProductTable from '../components/inventory/ProductTable';
import ProductModal from '../components/inventory/ProductModal';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export default function Inventory() {
  const { products, storeProfile, addProduct, updateProduct, deleteProduct } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortDir('asc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = products.filter((p) => {
      const status = getStockStatus(p.stockQuantity, p.lowStockThreshold);
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    const factor = sortDir === 'asc' ? 1 : -1;
    const statusRank = { OUT_OF_STOCK: 0, LOW_STOCK: 1, IN_STOCK: 2 };

    return [...filtered].sort((a, b) => {
      if (sortBy === 'costPrice' || sortBy === 'sellingPrice' || sortBy === 'stockQuantity') {
        return factor * (Number(a[sortBy]) - Number(b[sortBy]));
      }
      if (sortBy === 'margin') {
        const mA = calculateProfitMarginPercent(a.costPrice, a.sellingPrice);
        const mB = calculateProfitMarginPercent(b.costPrice, b.sellingPrice);
        return factor * (mA - mB);
      }
      if (sortBy === 'status') {
        const sA = statusRank[getStockStatus(a.stockQuantity, a.lowStockThreshold)];
        const sB = statusRank[getStockStatus(b.stockQuantity, b.lowStockThreshold)];
        return factor * (sA - sB);
      }
      return factor * collator.compare(a[sortBy] || '', b[sortBy] || '');
    });
  }, [products, search, statusFilter, sortBy, sortDir]);

  const handleSaveProduct = (formData) => {
    if (editingProduct) {
      updateProduct(editingProduct.id, formData);
    } else {
      addProduct(formData);
    }
  };

  const handleConfirmDelete = () => {
    if (deletingProduct) {
      deleteProduct(deletingProduct.id);
      setDeletingProduct(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-card border border-borderc rounded-xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="inventory-search" className="visually-hidden">
              Search inventory by SKU, name, or category
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-mutedtext"
              aria-hidden="true"
            />
            <input
              id="inventory-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, product name, or category..."
              className="w-full rounded-lg border border-borderc bg-subtle pl-10 pr-9 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear inventory search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-mutedtext hover:text-maintext"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="inventory-status-filter" className="visually-hidden">
              Filter by stock status
            </label>
            <select
              id="inventory-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-44 rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Stock Status</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportInventoryToCsv(filteredAndSorted)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-borderc bg-subtle px-3.5 py-2 text-xs font-semibold text-maintext hover:bg-appbg transition-colors min-h-[40px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="rf-btn-primary inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-contrast hover:bg-primary-hover transition-colors min-h-[40px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
          </button>
        </div>
      </div>

      {/* Product Table */}
      <ProductTable
        products={filteredAndSorted}
        totalProductCount={products.length}
        currency={storeProfile.currency}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onEdit={(prod) => {
          setEditingProduct(prod);
          setModalOpen(true);
        }}
        onDelete={(prod) => setDeletingProduct(prod)}
        onAddProduct={() => {
          setEditingProduct(null);
          setModalOpen(true);
        }}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('ALL');
        }}
      />

      {/* Add / Edit Modal */}
      <ProductModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProduct(null);
        }}
        initialProduct={editingProduct}
        existingSkus={products.map((p) => p.sku)}
        currency={storeProfile.currency}
        onSave={handleSaveProduct}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog.Root
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-borderc bg-card p-6 text-maintext shadow-2xl focus:outline-none">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--badge-danger-bg)] text-[var(--badge-danger-text)]">
                <Trash2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <Dialog.Title className="text-base font-bold text-maintext">
                  Delete Product?
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-mutedtext">
                  Are you sure you want to remove{' '}
                  <span className="font-semibold text-maintext">
                    {deletingProduct?.name}
                  </span>{' '}
                  ({deletingProduct?.sku}) from your inventory? Historical invoices will remain intact.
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
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Delete Product
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
