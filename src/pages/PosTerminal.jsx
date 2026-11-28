import React, { useState } from 'react';
import ProductGrid from '../components/pos/ProductGrid';
import CartPanel from '../components/pos/CartPanel';
import InvoiceModal from '../components/pos/InvoiceModal';

export default function PosTerminal() {
  const [completedOrder, setCompletedOrder] = useState(null);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <ProductGrid />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <CartPanel onCheckoutSuccess={(order) => setCompletedOrder(order)} />
        </div>
      </div>

      <InvoiceModal
        order={completedOrder}
        open={Boolean(completedOrder)}
        onClose={() => setCompletedOrder(null)}
      />
    </>
  );
}
