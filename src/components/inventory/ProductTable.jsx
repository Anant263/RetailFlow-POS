import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  PackageX,
} from 'lucide-react';
import {
  calculateProfitMarginPercent,
  formatCurrency,
  getStockStatus,
} from '../../utils/calculations';
import EmptyState from '../ui/EmptyState';

const COLUMNS = [
  { key: 'sku', label: 'SKU', align: 'left' },
  { key: 'name', label: 'Product Name', align: 'left' },
  { key: 'category', label: 'Category', align: 'left' },
  { key: 'costPrice', label: 'Cost Price', align: 'right' },
  { key: 'sellingPrice', label: 'Selling Price', align: 'right' },
  { key: 'margin', label: 'Margin %', align: 'right' },
  { key: 'stockQuantity', label: 'Stock Qty', align: 'right' },
  { key: 'status', label: 'Status', align: 'left' },
];

function StatusBadge({ stockQuantity, lowStockThreshold }) {
  const status = getStockStatus(stockQuantity, lowStockThreshold);

  if (status === 'OUT_OF_STOCK') {
    return (
      <Chip
        size="small"
        icon={<PackageX className="h-3.5 w-3.5" aria-hidden="true" />}
        label="Out of Stock"
        sx={{
          backgroundColor: 'var(--badge-danger-bg)',
          color: 'var(--badge-danger-text)',
          fontWeight: 600,
          fontSize: '0.72rem',
          '& .MuiChip-icon': { color: 'var(--badge-danger-text)', ml: '6px' },
        }}
      />
    );
  }

  if (status === 'LOW_STOCK') {
    return (
      <Chip
        size="small"
        icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
        label="Low Stock"
        sx={{
          backgroundColor: 'var(--badge-warn-bg)',
          color: 'var(--badge-warn-text)',
          fontWeight: 600,
          fontSize: '0.72rem',
          '& .MuiChip-icon': { color: 'var(--badge-warn-text)', ml: '6px' },
        }}
      />
    );
  }

  return (
    <Chip
      size="small"
      icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      label="In Stock"
      sx={{
        backgroundColor: 'var(--badge-success-bg)',
        color: 'var(--badge-success-text)',
        fontWeight: 600,
        fontSize: '0.72rem',
        '& .MuiChip-icon': { color: 'var(--badge-success-text)', ml: '6px' },
      }}
    />
  );
}

export default function ProductTable({
  products,
  totalProductCount,
  currency,
  sortBy,
  sortDir,
  onSort,
  onEdit,
  onDelete,
  onAddProduct,
  onResetFilters,
}) {
  if (products.length === 0) {
    if (totalProductCount === 0) {
      return (
        <EmptyState
          title="Your inventory is empty"
          description="Click '+ Add Product' to add your first item."
          actionLabel={onAddProduct ? '+ Add Product' : undefined}
          onAction={onAddProduct}
        />
      );
    }

    return (
      <EmptyState
        title="No inventory items found"
        description="No products match your search or status filter."
        actionLabel={onResetFilters ? 'Clear Filters' : undefined}
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="inventory-table-caption"
      className="bg-card border border-borderc rounded-xl shadow-sm overflow-x-auto"
    >
      <Table sx={{ minWidth: 880 }} aria-label="Inventory stock table">
        <caption id="inventory-table-caption" className="visually-hidden">
          Inventory stock table with SKU, product name, category, pricing, profit margin, stock quantity, and status
        </caption>
        <TableHead>
          <TableRow
            sx={{
              backgroundColor: 'var(--bg-subtle)',
              '& th': {
                borderBottom: '1px solid var(--border-color)',
                color: 'var(--text-muted)',
                fontWeight: 700,
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
              },
            }}
          >
            {COLUMNS.map((col) => {
              const isSorted = sortBy === col.key;
              const ariaSortValue = isSorted
                ? sortDir === 'asc'
                  ? 'ascending'
                  : 'descending'
                : undefined;

              return (
                <TableCell
                  key={col.key}
                  scope="col"
                  align={col.align}
                  aria-sort={ariaSortValue}
                  sx={{ p: 0 }}
                >
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    className={`flex w-full items-center gap-1.5 px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-mutedtext hover:text-maintext transition-colors min-h-[44px] ${
                      col.align === 'right' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>{col.label}</span>
                    {isSorted ? (
                      sortDir === 'asc' ? (
                        <ArrowUp className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      ) : (
                        <ArrowDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />
                    )}
                  </button>
                </TableCell>
              );
            })}
            <TableCell scope="col" align="right" sx={{ px: 2 }}>
              Actions
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {products.map((product) => {
            const margin = calculateProfitMarginPercent(
              product.costPrice,
              product.sellingPrice
            );

            return (
              <TableRow
                key={product.id}
                hover
                sx={{
                  '& td': {
                    borderBottom: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    fontSize: '0.875rem',
                  },
                  '&:last-child td': { borderBottom: 0 },
                  '&:hover': {
                    backgroundColor: 'var(--bg-subtle)',
                  },
                }}
              >
                <TableCell sx={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.78rem' }}>
                  {product.sku}
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-semibold text-maintext">{product.name}</p>
                    <p className="text-xs text-mutedtext">GST {product.taxPercent}%</p>
                  </div>
                </TableCell>
                <TableCell sx={{ color: 'var(--text-muted)' }}>
                  {product.category}
                </TableCell>
                <TableCell align="right" className="font-tabular">
                  {formatCurrency(product.costPrice, currency)}
                </TableCell>
                <TableCell align="right" className="font-tabular font-semibold">
                  {formatCurrency(product.sellingPrice, currency)}
                </TableCell>
                <TableCell align="right" className="font-tabular">
                  <span className="font-semibold text-primary">{margin.toFixed(1)}%</span>
                </TableCell>
                <TableCell align="right" className="font-tabular font-semibold">
                  {product.stockQuantity}
                  <span className="block text-[11px] font-normal text-mutedtext">
                    Min: {product.lowStockThreshold}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge
                    stockQuantity={product.stockQuantity}
                    lowStockThreshold={product.lowStockThreshold}
                  />
                </TableCell>
                <TableCell align="right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      aria-label={`Edit ${product.name}`}
                      className="rounded-lg p-2 text-mutedtext hover:bg-card hover:text-primary border border-transparent hover:border-borderc transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      aria-label={`Delete ${product.name}`}
                      className="rounded-lg p-2 text-mutedtext hover:bg-[var(--badge-danger-bg)] hover:text-[var(--badge-danger-text)] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
