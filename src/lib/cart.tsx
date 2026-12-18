"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type { CartPriceRef } from "@/lib/cart-ref";
import type { BuyerPaymentMethod } from "@/lib/marketplace-config";

export type CartItem = {
  id: string;
  gameSlug: string;
  gameName: string;
  serviceSlug: string;
  serviceName: string;
  summary: string;
  current?: string;
  desired?: string;
  amount?: number;
  region: string;
  queue: string;
  addons: string[];
  exampleAud: number;
  schedule?: string;
  priceRef?: CartPriceRef;
};

type CartValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotal: number;
  paymentMethod: BuyerPaymentMethod;
  setPaymentMethod: (method: BuyerPaymentMethod) => void;
  addItem: (item: Omit<CartItem, "id"> & { id?: string }) => void;
  removeItem: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);
const storageKey = "bfy-cart";
const methodKey = "bfy-payment-method";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<BuyerPaymentMethod>("card");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) setItems(JSON.parse(saved) as CartItem[]);
        const method = localStorage.getItem(methodKey);
        if (method === "card" || method === "amex" || method === "apple_pay" || method === "google_pay") setPaymentMethod(method);
      } catch {
        setItems([]);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(storageKey, JSON.stringify(items));
    localStorage.setItem(methodKey, paymentMethod);
  }, [items, paymentMethod, ready]);

  const value = useMemo<CartValue>(() => {
    return {
      items,
      ready,
      count: items.length,
      subtotal: items.reduce((sum, item) => sum + item.exampleAud, 0),
      paymentMethod,
      setPaymentMethod,
      addItem: (item) => {
        const next = { ...item, id: item.id ?? crypto.randomUUID() };
        setItems((current) => {
          const index = current.findIndex((entry) => entry.id === next.id);
          if (index === -1) return [...current, next];
          const copy = [...current];
          copy[index] = next;
          return copy;
        });
      },
      removeItem: (id) => setItems((current) => current.filter((item) => item.id !== id)),
      clear: () => setItems([]),
    };
  }, [items, paymentMethod, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
