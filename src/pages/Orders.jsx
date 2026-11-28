import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import {
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/calculations';
import OrderDrawer from '../components/orders/OrderDrawer';
import EmptyState from '../components/ui/EmptyState';

export default function Orders() {
  const { orders, storeProfile } = useStore();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (paymentFilter !== 'ALL' && order.paymentMethod !== paymentFilter) return false;
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.paymentMethod || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search, paymentFilter, statusFilter]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-card border border-borderc rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="orders-search" className="visually-hidden">
            Search invoices by ID, customer name, or payment mode
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-mutedtext"
            aria-hidden="true"
          />
          <input
            id="orders-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Invoice ID, Customer Name, or Payment Mode..."
            className="w-full rounded-lg border border-borderc bg-subtle pl-10 pr-9 py-2 text-sm text-maintext placeholder:text-mutedtext focus:border-primary focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear order search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-mutedtext hover:text-maintext"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap gap-3">
          <div>
            <label htmlFor="orders-payment-filter" className="visually-hidden">
              Filter by payment mode
            </label>
            <select
              id="orders-payment-filter"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full sm:w-40 rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Payments</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
          </div>

          <div>
            <label htmlFor="orders-status-filter" className="visually-hidden">
              Filter by order status
            </label>
            <select
              id="orders-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-40 rounded-lg border border-borderc bg-subtle px-3 py-2 text-sm text-maintext focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoice Ledger Table */}
      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Complete a sale in POS Terminal to generate your first invoice."
          actionLabel="Open POS Terminal"
          onAction={() => navigate('/pos')}
        />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          title="No matching invoices"
          description="Try clearing your search or selecting different payment/status filters."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearch('');
            setPaymentFilter('ALL');
            setStatusFilter('ALL');
          }}
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="orders-table-caption"
          className="bg-card border border-borderc rounded-xl shadow-sm overflow-x-auto"
        >
          <Table sx={{ minWidth: 820 }} aria-label="Orders and invoices ledger">
            <caption id="orders-table-caption" className="visually-hidden">
              Orders and returns invoice ledger; select a row to view details or process a refund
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
                <TableCell scope="col">Invoice ID</TableCell>
                <TableCell scope="col">Date &amp; Time</TableCell>
                <TableCell scope="col">Customer</TableCell>
                <TableCell scope="col">Payment</TableCell>
                <TableCell scope="col" align="right">
                  Items
                </TableCell>
                <TableCell scope="col" align="right">
                  Grand Total
                </TableCell>
                <TableCell scope="col">Status</TableCell>
                <TableCell scope="col" align="right">
                  Receipt
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredOrders.map((order) => {
                const isRefunded = order.status === 'REFUNDED';

                return (
                  <TableRow
                    key={order.id}
                    hover
                    onClick={() => setSelectedOrderId(order.id)}
                    sx={{
                      cursor: 'pointer',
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
                    <TableCell sx={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: 'var(--color-primary) !important' }}>
                      {order.id}
                    </TableCell>
                    <TableCell sx={{ color: 'var(--text-muted) !important', whiteSpace: 'nowrap' }}>
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{order.customerName}</TableCell>
                    <TableCell>{order.paymentMethod}</TableCell>
                    <TableCell align="right" className="font-tabular">
                      {order.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0) || 0}
                    </TableCell>
                    <TableCell align="right" className="font-tabular font-bold">
                      {formatCurrency(order.grandTotal, storeProfile.currency)}
                    </TableCell>
                    <TableCell>
                      {isRefunded ? (
                        <Chip
                          size="small"
                          icon={<AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                          label="REFUNDED"
                          sx={{
                            backgroundColor: 'var(--badge-danger-bg)',
                            color: 'var(--badge-danger-text)',
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            '& .MuiChip-icon': { color: 'var(--badge-danger-text)', ml: '6px' },
                          }}
                        />
                      ) : (
                        <Chip
                          size="small"
                          icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          label="COMPLETED"
                          sx={{
                            backgroundColor: 'var(--badge-success-bg)',
                            color: 'var(--badge-success-text)',
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            '& .MuiChip-icon': { color: 'var(--badge-success-text)', ml: '6px' },
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrderId(order.id);
                        }}
                        aria-label={`View receipt for ${order.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-borderc bg-subtle px-2.5 py-1.5 text-xs font-semibold text-maintext hover:bg-appbg transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <OrderDrawer
        order={selectedOrder}
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
      />
    </div>
  );
}
