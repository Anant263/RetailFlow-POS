/**
 * Financial, tax, margin, and KPI calculation utilities for RetailFlow.
 */

export function roundCurrency(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(value, currency = '₹') {
  const amount = Number(value || 0);
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency}${formatted}`;
}

export function calculateProfitMarginPercent(costPrice, sellingPrice) {
  const cost = Number(costPrice || 0);
  const sell = Number(sellingPrice || 0);
  if (sell <= 0) return 0;
  return roundCurrency(((sell - cost) / sell) * 100);
}

/**
 * Calculates cart / invoice totals given line items and an optional flat discount amount.
 * Discount is applied proportionally across items before GST calculation,
 * or subtracted from subtotal, with GST applied proportionally on the taxable value.
 */
export function calculateCartTotals(cartItems, rawDiscountAmount = 0) {
  const items = Array.isArray(cartItems) ? cartItems : [];

  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + Number(item.sellingPrice ?? item.unitPrice ?? 0) * Number(item.quantity || 0), 0)
  );

  const parsedDiscount = Math.max(0, Number(rawDiscountAmount || 0));
  const discountAmount = roundCurrency(Math.min(parsedDiscount, subtotal));
  const discountRatio = subtotal > 0 ? discountAmount / subtotal : 0;

  let taxAmount = 0;
  let grossCost = 0;

  const normalizedItems = items.map((item) => {
    const unitPrice = Number(item.sellingPrice ?? item.unitPrice ?? 0);
    const costPrice = Number(item.costPrice || 0);
    const qty = Number(item.quantity || 0);
    const taxPercent = Number(item.taxPercent || 0);

    const lineSubtotal = roundCurrency(unitPrice * qty);
    const taxableAfterDiscount = roundCurrency(lineSubtotal * (1 - discountRatio));
    const lineTax = roundCurrency((taxableAfterDiscount * taxPercent) / 100);
    const lineTotal = roundCurrency(taxableAfterDiscount + lineTax);

    taxAmount = roundCurrency(taxAmount + lineTax);
    grossCost = roundCurrency(grossCost + costPrice * qty);

    return {
      productId: item.productId || item.id,
      sku: item.sku,
      name: item.name,
      category: item.category || 'General',
      quantity: qty,
      costPrice,
      unitPrice,
      taxPercent,
      lineSubtotal,
      lineTax,
      lineTotal,
    };
  });

  const grandTotal = roundCurrency(subtotal - discountAmount + taxAmount);
  const netProfit = roundCurrency(subtotal - grossCost - discountAmount);

  return {
    items: normalizedItems,
    subtotal,
    discountAmount,
    taxAmount,
    grandTotal,
    netProfit,
  };
}

export function getStockStatus(stockQuantity, lowStockThreshold) {
  const qty = Number(stockQuantity || 0);
  const threshold = Number(lowStockThreshold || 0);
  if (qty <= 0) return 'OUT_OF_STOCK';
  if (qty <= threshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}

export function aggregateDashboardKpis(orders, products) {
  const completedOrders = (orders || []).filter((o) => o.status !== 'REFUNDED');

  const totalRevenue = roundCurrency(
    completedOrders.reduce((sum, o) => sum + Number(o.grandTotal || 0), 0)
  );
  const netProfit = roundCurrency(
    completedOrders.reduce((sum, o) => sum + Number(o.netProfit || 0), 0)
  );
  const totalOrders = completedOrders.length;

  const lowStockItems = (products || []).filter(
    (p) => Number(p.stockQuantity || 0) <= Number(p.lowStockThreshold || 0)
  );

  return {
    totalRevenue,
    netProfit,
    totalOrders,
    lowStockCount: lowStockItems.length,
    lowStockItems,
  };
}

/**
 * Builds last 7 days daily revenue & profit series (oldest -> today).
 */
export function buildSevenDaySeries(orders) {
  const completedOrders = (orders || []).filter((o) => o.status !== 'REFUNDED');
  const days = [];
  const now = new Date();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    days.push({
      dateKey: key,
      label,
      revenue: 0,
      profit: 0,
      orders: 0,
    });
  }

  const dayMap = Object.fromEntries(days.map((d) => [d.dateKey, d]));

  completedOrders.forEach((order) => {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    if (dayMap[key]) {
      dayMap[key].revenue = roundCurrency(dayMap[key].revenue + Number(order.grandTotal || 0));
      dayMap[key].profit = roundCurrency(dayMap[key].profit + Number(order.netProfit || 0));
      dayMap[key].orders += 1;
    }
  });

  return days;
}

/**
 * Aggregates revenue by product category across completed orders.
 */
export function buildCategoryBreakdown(orders, products) {
  const productCategoryMap = new Map(
    (products || []).map((p) => [p.id, p.category])
  );
  const totals = new Map();

  (orders || [])
    .filter((o) => o.status !== 'REFUNDED')
    .forEach((order) => {
      (order.items || []).forEach((item) => {
        const category =
          item.category || productCategoryMap.get(item.productId) || 'General';
        const lineRevenue = Number(item.lineTotal ?? item.lineSubtotal ?? 0);
        totals.set(category, roundCurrency((totals.get(category) || 0) + lineRevenue));
      });
    });

  return Array.from(totals.entries())
    .map(([category, revenue]) => ({ category, revenue }))
    .sort((a, b) => b.revenue - a.revenue);
}
