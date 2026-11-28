import { calculateProfitMarginPercent, getStockStatus } from './calculations';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportInventoryToCsv(products, filename = 'retailflow-inventory.csv') {
  const headers = [
    'SKU',
    'Product Name',
    'Category',
    'Cost Price',
    'Selling Price',
    'GST %',
    'Profit Margin %',
    'Stock Quantity',
    'Low Stock Threshold',
    'Status',
  ];

  const rows = (products || []).map((p) => {
    const margin = calculateProfitMarginPercent(p.costPrice, p.sellingPrice);
    const status = getStockStatus(p.stockQuantity, p.lowStockThreshold);
    const statusLabel =
      status === 'OUT_OF_STOCK'
        ? 'Out of Stock'
        : status === 'LOW_STOCK'
        ? 'Low Stock'
        : 'In Stock';

    return [
      p.sku,
      p.name,
      p.category,
      p.costPrice,
      p.sellingPrice,
      p.taxPercent,
      margin,
      p.stockQuantity,
      p.lowStockThreshold,
      statusLabel,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
