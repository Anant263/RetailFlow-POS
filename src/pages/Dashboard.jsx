import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  PackageX,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import {
  aggregateDashboardKpis,
  buildCategoryBreakdown,
  buildSevenDaySeries,
  formatCurrency,
} from '../utils/calculations';
import KpiCard from '../components/ui/KpiCard';
import OrderDrawer from '../components/orders/OrderDrawer';
import EmptyState from '../components/ui/EmptyState';

function ThemedTooltip({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-borderc bg-card px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-bold text-maintext mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="text-mutedtext capitalize">{entry.name}:</span>
            <span className="font-semibold text-maintext font-tabular">
              {formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { orders, products, storeProfile } = useStore();
  const { isDark } = useTheme();
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const kpis = useMemo(
    () => aggregateDashboardKpis(orders, products),
    [orders, products]
  );

  const sevenDayData = useMemo(() => buildSevenDaySeries(orders), [orders]);
  const categoryData = useMemo(
    () => buildCategoryBreakdown(orders, products),
    [orders, products]
  );

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const chartColors = {
    primary: isDark ? '#91B9A3' : '#476B59',
    secondary: isDark ? '#5C8A72' : '#7CA38E',
    axis: isDark ? '#A0B1A8' : '#718078',
    grid: isDark ? '#35443E' : '#D4DCD7',
  };

  return (
    <div className="space-y-6">
      {/* 4 KPI Summary Cards */}
      <section aria-label="Key business metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(kpis.totalRevenue, storeProfile.currency)}
          subtitle="Excludes refunded invoices"
          icon={IndianRupee}
          tone="default"
        />
        <KpiCard
          title="Net Profit"
          value={formatCurrency(kpis.netProfit, storeProfile.currency)}
          subtitle="Gross margin minus discounts"
          icon={TrendingUp}
          tone="success"
        />
        <KpiCard
          title="Total Orders"
          value={kpis.totalOrders.toLocaleString('en-IN')}
          subtitle={`${orders.filter((o) => o.status === 'REFUNDED').length} refunded`}
          icon={ShoppingBag}
          tone="default"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={String(kpis.lowStockCount)}
          subtitle={
            kpis.lowStockCount > 0
              ? 'Items at or below reorder level'
              : 'All stock levels healthy'
          }
          icon={AlertTriangle}
          tone={kpis.lowStockCount > 0 ? 'warning' : 'success'}
        />
      </section>

      {/* Interactive Recharts Analytics */}
      <section aria-label="Sales analytics charts" className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-card border border-borderc rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-maintext">7-Day Revenue &amp; Profit</h2>
              <p className="text-xs text-mutedtext">
                Daily completed sales performance over the last 7 days
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sevenDayData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rfRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: chartColors.axis, fontSize: 12 }}
                  axisLine={{ stroke: chartColors.grid }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartColors.axis, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${storeProfile.currency}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                />
                <Tooltip
                  content={<ThemedTooltip currency={storeProfile.currency} />}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={chartColors.primary}
                  strokeWidth={2.5}
                  fill="url(#rfRevenueGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Net Profit"
                  stroke={chartColors.secondary}
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-card border border-borderc rounded-xl p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-maintext">Category Sales Breakdown</h2>
            <p className="text-xs text-mutedtext">
              Revenue distribution by product category
            </p>
          </div>

          {categoryData.length === 0 ? (
            <EmptyState
              title="No category sales yet"
              description="Complete a sale in the POS terminal to populate category analytics."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={chartColors.grid}
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: chartColors.axis, fontSize: 11 }}
                    axisLine={{ stroke: chartColors.grid }}
                    tickLine={false}
                    tickFormatter={(v) => `${storeProfile.currency}${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={120}
                    tick={{ fill: chartColors.axis, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<ThemedTooltip currency={storeProfile.currency} />}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill={chartColors.primary}
                    radius={[0, 6, 6, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Low Stock Alerts & Recent Orders */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Low Stock Alerts List */}
        <div className="lg:col-span-5 bg-card border border-borderc rounded-xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-maintext">Low Stock Alerts</h2>
              <p className="text-xs text-mutedtext">
                Products at or below threshold
              </p>
            </div>
            <Link
              to="/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Manage Stock
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {products.length === 0 ? (
            <EmptyState
              title="No products in inventory yet"
              description="Add items in Inventory to track stock levels and reorder alerts."
            />
          ) : kpis.lowStockItems.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All inventory healthy"
              description="No products are currently at or below their low-stock threshold."
            />
          ) : (
            <ul className="divide-y divide-borderc/60 flex-1">
              {kpis.lowStockItems.map((item) => {
                const isZero = Number(item.stockQuantity) === 0;
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-maintext truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-mutedtext font-mono">
                        {item.sku} &middot; Threshold: {item.lowStockThreshold}
                      </p>
                    </div>
                    {isZero ? (
                      <span className="rf-badge shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--badge-danger-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--badge-danger-text)]">
                        <PackageX className="h-3.5 w-3.5" aria-hidden="true" />
                        Out of Stock
                      </span>
                    ) : (
                      <span className="rf-badge shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--badge-warn-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--badge-warn-text)] font-tabular">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.stockQuantity} left
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recent Orders Feed */}
        <div className="lg:col-span-7 bg-card border border-borderc rounded-xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-maintext">Recent Orders</h2>
              <p className="text-xs text-mutedtext">
                Click an invoice to view receipt or process refund
              </p>
            </div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View Ledger
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <EmptyState
              title="No orders recorded yet"
              description="Head over to the POS Terminal to ring up your first customer sale."
            />
          ) : (
            <ul className="divide-y divide-borderc/60 flex-1">
              {recentOrders.map((order) => {
                const isRefunded = order.status === 'REFUNDED';
                return (
                  <li key={order.id} className="py-2 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-subtle transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-primary">
                            {order.id}
                          </span>
                          <span className="text-sm font-semibold text-maintext truncate">
                            {order.customerName}
                          </span>
                        </div>
                        <p className="text-xs text-mutedtext mt-0.5">
                          {new Date(order.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}{' '}
                          &middot; {order.paymentMethod} &middot; {order.items?.length || 0} items
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-sm font-bold text-maintext font-tabular">
                          {formatCurrency(order.grandTotal, storeProfile.currency)}
                        </span>
                        {isRefunded ? (
                          <span className="rf-badge inline-flex items-center gap-1 rounded-full bg-[var(--badge-danger-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--badge-danger-text)]">
                            <AlertCircle className="h-3 w-3" aria-hidden="true" />
                            REFUNDED
                          </span>
                        ) : (
                          <span className="rf-badge inline-flex items-center gap-1 rounded-full bg-[var(--badge-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--badge-success-text)]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            COMPLETED
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <OrderDrawer
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}
