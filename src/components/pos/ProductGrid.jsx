import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import { Search, Plus, AlertTriangle, PackageX, CheckCircle2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatCurrency, getStockStatus } from '../../utils/calculations';
import EmptyState from '../ui/EmptyState';

export default function ProductGrid() {
  const { products, categories, storeProfile, cart, addToCart } = useStore();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const searchInputRef = useRef(null);

  // Press `/` anywhere (when not already typing in an input) to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== '/') return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        document.activeElement?.isContentEditable;
      if (isEditable) return;
      e.preventDefault();
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    cart.forEach((item) => map.set(item.id, item.quantity));
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === 'ALL' || p.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, search]);

  return (
    <section aria-label="Product catalog" className="flex flex-col gap-4">
      {/* Search Bar */}
      <div className="bg-card border border-borderc rounded-xl p-3.5 shadow-sm">
        <div className="relative">
          <label htmlFor="pos-product-search" className="visually-hidden">
            Search products by name, SKU, or category
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-mutedtext"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="pos-product-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or category... (Press /)"
            className="w-full rounded-lg border border-borderc bg-subtle pl-10 pr-9 py-2.5 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear product search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-mutedtext hover:text-maintext"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Radix Category Filter Tabs */}
        <Tabs.Root
          value={selectedCategory}
          onValueChange={setSelectedCategory}
          className="mt-3"
        >
          <Tabs.List
            aria-label="Filter products by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            <Tabs.Trigger
              value="ALL"
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors border border-transparent data-[state=active]:bg-primary data-[state=active]:text-primary-contrast data-[state=inactive]:bg-subtle data-[state=inactive]:text-mutedtext data-[state=inactive]:hover:text-maintext data-[state=inactive]:border-borderc"
            >
              All ({products.length})
            </Tabs.Trigger>
            {categories.map((cat) => (
              <Tabs.Trigger
                key={cat}
                value={cat}
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors border border-transparent data-[state=active]:bg-primary data-[state=active]:text-primary-contrast data-[state=inactive]:bg-subtle data-[state=inactive]:text-mutedtext data-[state=inactive]:hover:text-maintext data-[state=inactive]:border-borderc"
              >
                {cat}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </Tabs.Root>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <EmptyState
          title="Your inventory is empty"
          description="Add products in Inventory to start billing customers in the POS terminal."
          actionLabel="Go to Inventory"
          onAction={() => navigate('/inventory')}
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          title="No products match your search"
          description="Try clearing your search term or switching to the All category tab."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setSelectedCategory('ALL');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredProducts.map((product) => {
            const stockStatus = getStockStatus(
              product.stockQuantity,
              product.lowStockThreshold
            );
            const isOutOfStock = Number(product.stockQuantity) === 0;
            const inCartQty = cartQtyMap.get(product.id) || 0;
            const atLimit = inCartQty >= Number(product.stockQuantity);

            return (
              <button
                key={product.id}
                type="button"
                disabled={isOutOfStock}
                onClick={() => addToCart(product)}
                aria-label={`${product.name}, ${formatCurrency(
                  product.sellingPrice,
                  storeProfile.currency
                )}, ${product.stockQuantity} in stock${
                  isOutOfStock ? ', out of stock' : ', add to cart'
                }`}
                className={`group relative flex flex-col justify-between text-left rounded-xl border p-4 transition-all min-h-[132px] ${
                  isOutOfStock
                    ? 'bg-subtle/60 border-borderc opacity-65 cursor-not-allowed'
                    : 'bg-card border-borderc hover:border-primary hover:shadow-md active:scale-[0.99]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-mutedtext">
                      {product.sku}
                    </span>

                    {stockStatus === 'OUT_OF_STOCK' ? (
                      <span className="rf-badge inline-flex items-center gap-1 rounded-full bg-[var(--badge-danger-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--badge-danger-text)]">
                        <PackageX className="h-3 w-3" aria-hidden="true" />
                        Out of Stock
                      </span>
                    ) : stockStatus === 'LOW_STOCK' ? (
                      <span className="rf-badge inline-flex items-center gap-1 rounded-full bg-[var(--badge-warn-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--badge-warn-text)]">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Low: {product.stockQuantity}
                      </span>
                    ) : (
                      <span className="rf-badge inline-flex items-center gap-1 rounded-full bg-[var(--badge-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--badge-success-text)]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {product.stockQuantity} left
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-sm font-semibold text-maintext line-clamp-2 leading-snug">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-[11px] text-mutedtext">
                    {product.category} &middot; GST {product.taxPercent}%
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-borderc/60 flex items-center justify-between">
                  <span className="text-base font-bold text-maintext font-tabular">
                    {formatCurrency(product.sellingPrice, storeProfile.currency)}
                  </span>

                  {!isOutOfStock && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        inCartQty > 0
                          ? 'bg-primary text-primary-contrast'
                          : 'bg-subtle text-primary group-hover:bg-primary group-hover:text-primary-contrast'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {inCartQty > 0
                        ? atLimit
                          ? `Max (${inCartQty})`
                          : `In Cart (${inCartQty})`
                        : 'Add'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
