import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  DEFAULT_STORE_PROFILE,
  INITIAL_PRODUCTS,
  createInitialOrders,
} from '../data/seedData';
import { calculateCartTotals } from '../utils/calculations';
import {
  ensureBlankUserWorkspace,
  getUserStorageKeys,
  useAuth,
} from './AuthContext';

const GUEST_KEYS = {
  PRODUCTS: 'rf_guest_products',
  ORDERS: 'rf_guest_orders',
  SETTINGS: 'rf_guest_settings',
  INITIALIZED: 'rf_guest_initialized',
};

const StoreContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback if JSON is invalid or storage is blocked
  }
  return fallback;
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getScopeIdentifier(currentUser) {
  return currentUser
    ? `user:${String(currentUser.email).trim().toLowerCase()}`
    : 'guest';
}

function getKeysForScope(scope) {
  if (scope.startsWith('user:')) {
    const email = scope.slice(5);
    return getUserStorageKeys(email);
  }
  return GUEST_KEYS;
}

function loadScopedWorkspace(currentUser) {
  const scope = getScopeIdentifier(currentUser);

  if (currentUser) {
    const email = String(currentUser.email).trim().toLowerCase();
    ensureBlankUserWorkspace(email, currentUser.storeName);
    const keys = getUserStorageKeys(email);

    const savedProducts = readStorage(keys.PRODUCTS, []);
    const savedOrders = readStorage(keys.ORDERS, []);
    const savedSettings = readStorage(keys.SETTINGS, {
      ...DEFAULT_STORE_PROFILE,
      storeName: currentUser.storeName || 'My Retail Store',
      address: '',
      phone: '',
      gstin: '',
      email,
    });

    return {
      scope,
      products: Array.isArray(savedProducts) ? savedProducts : [],
      orders: Array.isArray(savedOrders) ? savedOrders : [],
      storeProfile: savedSettings,
    };
  }

  // Guest / Demo Mode: hydrate with seed data if rf_guest_* is empty
  try {
    const isInitialized = localStorage.getItem(GUEST_KEYS.INITIALIZED);
    const hasProducts = localStorage.getItem(GUEST_KEYS.PRODUCTS) !== null;

    if (!isInitialized || !hasProducts) {
      const seedProducts = INITIAL_PRODUCTS;
      const seedOrders = createInitialOrders();
      const seedProfile = DEFAULT_STORE_PROFILE;

      writeStorage(GUEST_KEYS.PRODUCTS, seedProducts);
      writeStorage(GUEST_KEYS.ORDERS, seedOrders);
      writeStorage(GUEST_KEYS.SETTINGS, seedProfile);
      localStorage.setItem(GUEST_KEYS.INITIALIZED, 'true');

      return {
        scope,
        products: seedProducts,
        orders: seedOrders,
        storeProfile: seedProfile,
      };
    }
  } catch {
    // Fallback to in-memory seed data
  }

  return {
    scope,
    products: readStorage(GUEST_KEYS.PRODUCTS, INITIAL_PRODUCTS),
    orders: readStorage(GUEST_KEYS.ORDERS, createInitialOrders()),
    storeProfile: readStorage(GUEST_KEYS.SETTINGS, DEFAULT_STORE_PROFILE),
  };
}

export function StoreProvider({ children }) {
  const { currentUser, syncUserStoreName } = useAuth();
  const activeScope = getScopeIdentifier(currentUser);

  // Atomic scoped state prevents cross-workspace leakage during login/logout transitions
  const [workspace, setWorkspace] = useState(() => loadScopedWorkspace(currentUser));
  const [cart, setCart] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Reload workspace immediately when auth scope switches (Guest <-> User)
  useEffect(() => {
    setWorkspace((prev) => {
      if (prev.scope === activeScope) return prev;
      return loadScopedWorkspace(currentUser);
    });
    setCart([]);
  }, [activeScope, currentUser]);

  // Persist workspace to its own scoped localStorage keys
  useEffect(() => {
    const keys = getKeysForScope(workspace.scope);
    writeStorage(keys.PRODUCTS, workspace.products);
    writeStorage(keys.ORDERS, workspace.orders);
    writeStorage(keys.SETTINGS, workspace.storeProfile);
  }, [workspace]);

  const { products, orders, storeProfile } = workspace;

  const notify = useCallback((title, description = '', variant = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, description, variant }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // --- Inventory CRUD ---
  const addProduct = useCallback(
    (productData) => {
      const newProduct = {
        ...productData,
        id: `prod-${Date.now().toString(36)}`,
        costPrice: Number(productData.costPrice),
        sellingPrice: Number(productData.sellingPrice),
        taxPercent: Number(productData.taxPercent),
        stockQuantity: Number(productData.stockQuantity),
        lowStockThreshold: Number(productData.lowStockThreshold),
      };
      setWorkspace((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
      }));
      notify('Product added', `${newProduct.name} (${newProduct.sku}) added to inventory.`);
      return newProduct;
    },
    [notify]
  );

  const updateProduct = useCallback(
    (id, updates) => {
      const normalized = {
        ...updates,
        costPrice: Number(updates.costPrice),
        sellingPrice: Number(updates.sellingPrice),
        taxPercent: Number(updates.taxPercent),
        stockQuantity: Number(updates.stockQuantity),
        lowStockThreshold: Number(updates.lowStockThreshold),
      };
      setWorkspace((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...normalized } : p)),
      }));
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.id !== id) return item;
            const cappedQty = Math.min(item.quantity, normalized.stockQuantity);
            return cappedQty > 0
              ? { ...item, ...normalized, quantity: cappedQty }
              : null;
          })
          .filter(Boolean)
      );
      notify('Product updated', `${normalized.name} changes saved.`);
    },
    [notify]
  );

  const deleteProduct = useCallback(
    (id) => {
      const target = products.find((p) => p.id === id);
      setWorkspace((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      setCart((prev) => prev.filter((item) => item.id !== id));
      notify(
        'Product deleted',
        target ? `${target.name} removed from inventory.` : 'Product removed.',
        'info'
      );
    },
    [products, notify]
  );

  // --- POS Cart Actions ---
  const addToCart = useCallback(
    (product) => {
      if (Number(product.stockQuantity) <= 0) {
        notify('Out of stock', `${product.name} is currently out of stock.`, 'error');
        return;
      }

      setCart((prev) => {
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          if (existing.quantity >= product.stockQuantity) {
            notify(
              'Stock limit reached',
              `Only ${product.stockQuantity} units available for ${product.name}.`,
              'warning'
            );
            return prev;
          }
          return prev.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [...prev, { ...product, quantity: 1 }];
      });
    },
    [notify]
  );

  const updateCartQty = useCallback(
    (productId, nextQty) => {
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? Number(product.stockQuantity) : 0;

      if (nextQty <= 0) {
        setCart((prev) => prev.filter((item) => item.id !== productId));
        return;
      }

      if (nextQty > maxStock) {
        notify(
          'Stock limit reached',
          `Maximum ${maxStock} units available in stock.`,
          'warning'
        );
        setCart((prev) =>
          prev.map((item) =>
            item.id === productId ? { ...item, quantity: maxStock } : item
          )
        );
        return;
      }

      setCart((prev) =>
        prev.map((item) =>
          item.id === productId ? { ...item, quantity: nextQty } : item
        )
      );
    },
    [products, notify]
  );

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // --- Atomic Checkout Flow ---
  const checkoutSale = useCallback(
    ({ customerName = 'Walk-in Customer', paymentMethod = 'Cash', discountAmount = 0 }) => {
      if (cart.length === 0) {
        notify('Cart is empty', 'Add products before completing a sale.', 'error');
        return null;
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const item of cart) {
        const liveProduct = productMap.get(item.id);
        if (!liveProduct || liveProduct.stockQuantity < item.quantity) {
          notify(
            'Insufficient stock',
            `Not enough stock for ${item.name}. Available: ${liveProduct?.stockQuantity ?? 0}.`,
            'error'
          );
          return null;
        }
      }

      const totals = calculateCartTotals(cart, discountAmount);
      const nextNum = 1001 + orders.length;
      const invoiceId = `INV-${new Date().getFullYear()}-${String(nextNum).padStart(4, '0')}`;

      const newOrder = {
        id: invoiceId,
        createdAt: new Date().toISOString(),
        customerName: customerName.trim() || 'Walk-in Customer',
        paymentMethod,
        status: 'COMPLETED',
        ...totals,
      };

      const soldQuantities = new Map(cart.map((c) => [c.id, c.quantity]));
      setWorkspace((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const sold = soldQuantities.get(p.id);
          if (!sold) return p;
          return { ...p, stockQuantity: Math.max(0, p.stockQuantity - sold) };
        }),
        orders: [newOrder, ...prev.orders],
      }));

      setCart([]);
      notify('Sale completed', `Invoice ${newOrder.id} generated.`, 'success');
      return newOrder;
    },
    [cart, products, orders.length, notify]
  );

  // --- Refund Flow ---
  const processRefund = useCallback(
    (orderId) => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) return null;
      if (targetOrder.status === 'REFUNDED') {
        notify('Already refunded', `Invoice ${orderId} was already refunded.`, 'info');
        return targetOrder;
      }

      const restoredQuantities = new Map();
      (targetOrder.items || []).forEach((item) => {
        const key = item.productId || item.id;
        restoredQuantities.set(
          key,
          (restoredQuantities.get(key) || 0) + Number(item.quantity || 0)
        );
      });

      const refundedOrder = {
        ...targetOrder,
        status: 'REFUNDED',
        refundedAt: new Date().toISOString(),
      };

      setWorkspace((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const restoreQty = restoredQuantities.get(p.id);
          if (!restoreQty) return p;
          return { ...p, stockQuantity: Number(p.stockQuantity) + restoreQty };
        }),
        orders: prev.orders.map((o) => (o.id === orderId ? refundedOrder : o)),
      }));

      notify(
        'Refund processed',
        `Invoice ${orderId} marked REFUNDED and inventory restored.`,
        'info'
      );
      return refundedOrder;
    },
    [orders, notify]
  );

  // --- Store Profile & Data Backup/Reset ---
  const updateStoreProfile = useCallback(
    (nextProfile) => {
      setWorkspace((prev) => ({
        ...prev,
        storeProfile: { ...prev.storeProfile, ...nextProfile },
      }));
      if (nextProfile.storeName) {
        syncUserStoreName(nextProfile.storeName);
      }
      notify('Settings saved', 'Store profile updated across the application.');
    },
    [notify, syncUserStoreName]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        version: '1.0',
        workspaceScope: workspace.scope,
        exportedAt: new Date().toISOString(),
        storeProfile,
        products,
        orders,
      },
      null,
      2
    );
  }, [workspace.scope, storeProfile, products, orders]);

  const importBackupJson = useCallback(
    (rawJson) => {
      try {
        const parsed = JSON.parse(rawJson);
        if (!Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
          notify('Invalid backup', 'JSON must include products and orders arrays.', 'error');
          return false;
        }
        setWorkspace((prev) => ({
          ...prev,
          products: parsed.products,
          orders: parsed.orders,
          storeProfile:
            parsed.storeProfile && typeof parsed.storeProfile === 'object'
              ? { ...prev.storeProfile, ...parsed.storeProfile }
              : prev.storeProfile,
        }));
        if (parsed.storeProfile?.storeName) {
          syncUserStoreName(parsed.storeProfile.storeName);
        }
        setCart([]);
        notify('Backup restored', 'All products, orders, and store settings imported.');
        return true;
      } catch {
        notify('Import failed', 'Could not parse JSON backup file.', 'error');
        return false;
      }
    },
    [notify, syncUserStoreName]
  );

  const resetToDemoData = useCallback(() => {
    if (currentUser) {
      // For authenticated users, clear their workspace rather than injecting demo seed data
      setWorkspace((prev) => ({
        ...prev,
        products: [],
        orders: [],
      }));
      setCart([]);
      notify('Workspace cleared', 'All products and orders in your store workspace were cleared.', 'info');
      return;
    }

    const seedProducts = INITIAL_PRODUCTS;
    const seedOrders = createInitialOrders();
    const seedProfile = DEFAULT_STORE_PROFILE;

    setWorkspace({
      scope: 'guest',
      products: seedProducts,
      orders: seedOrders,
      storeProfile: seedProfile,
    });
    setCart([]);

    try {
      localStorage.setItem(GUEST_KEYS.INITIALIZED, 'true');
    } catch {
      // Ignore storage error
    }

    notify('Demo data restored', 'Inventory, orders, and store profile reset to defaults.');
  }, [currentUser, notify]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return Array.from(set).sort();
  }, [products]);

  return (
    <StoreContext.Provider
      value={{
        isGuestMode: !currentUser,
        products,
        orders,
        storeProfile,
        cart,
        categories,
        toasts,
        notify,
        dismissToast,
        addProduct,
        updateProduct,
        deleteProduct,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        checkoutSale,
        processRefund,
        updateStoreProfile,
        exportBackupJson,
        importBackupJson,
        resetToDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
