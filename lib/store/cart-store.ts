import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product, CartItem, CartVariantMeta } from "@/lib/types/product";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

function canonicalOptionsKey(options: Record<string, string>): string {
  const sortedEntries = Object.entries(options)
    .sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map(([k, v]) => [k.trim().toLowerCase(), String(v).trim()]);
  return JSON.stringify(Object.fromEntries(sortedEntries));
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: Product,
    quantity?: number,
    selectedOptions?: Record<string, string>,
    variant?: CartVariantMeta | null
  ) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      addItem: (product, quantity = 1, selectedOptions = {}, variant = null) => {
        set((state) => {
          const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
          const resolvedOptions =
            selectedOptions && Object.keys(selectedOptions).length > 0
              ? selectedOptions
              : variant?.attributes || {};

          const hasVariantUuid = Boolean(variant?.id && isUuid(variant.id));
          const resolvedId = hasVariantUuid
            ? variant!.id.trim()
            : `${product.id}-${canonicalOptionsKey(resolvedOptions)}`;

          const resolvedPrice =
            variant?.price !== undefined &&
            variant?.price !== null &&
            Number(variant.price) > 0
              ? Number(variant.price)
              : Number(product.price) || 0;

          const resolvedWeight =
            variant?.weight_kg !== undefined &&
            variant?.weight_kg !== null &&
            !Number.isNaN(Number(variant.weight_kg))
              ? Number(variant.weight_kg)
              : Number(product.weight_kg) || 0;

          const rawStock =
            variant?.effective_stock ??
            variant?.stock_quantity ??
            product.stock_quantity;
          const resolvedStock =
            rawStock !== undefined &&
            rawStock !== null &&
            Number.isFinite(Number(rawStock))
              ? Math.max(0, Number(rawStock))
              : 0;

          const normalizedProduct: Product = {
            ...product,
            price: resolvedPrice,
            stock_quantity: resolvedStock,
            weight_kg: resolvedWeight,
          };

          const existingItem = state.items.find(
            (item) => item.id === resolvedId
          );

          if (existingItem) {
            const combinedQty = existingItem.quantity + safeQty;
            const cappedQty =
              resolvedStock > 0
                ? Math.min(combinedQty, resolvedStock)
                : combinedQty;

            return {
              items: state.items.map((item) =>
                item.id === resolvedId
                  ? {
                      ...item,
                      product: normalizedProduct,
                      quantity: cappedQty,
                      variant_id: hasVariantUuid
                        ? resolvedId
                        : item.variant_id,
                      selectedOptions: resolvedOptions,
                      weight_kg: resolvedWeight,
                      stock_quantity: resolvedStock,
                      price: resolvedPrice,
                      image_url: variant?.image_url || item.image_url,
                    }
                  : item
              ),
            };
          }

          const initialQty =
            resolvedStock > 0 ? Math.min(safeQty, resolvedStock) : safeQty;

          const newItem: CartItem = {
            id: resolvedId,
            variant_id: hasVariantUuid ? resolvedId : undefined,
            product: normalizedProduct,
            quantity: initialQty,
            selectedOptions: resolvedOptions,
            weight_kg: resolvedWeight,
            stock_quantity: resolvedStock,
            price: resolvedPrice,
            image_url: variant?.image_url || undefined,
          };

          return {
            items: [...state.items, newItem],
          };
        });
      },

      removeItem: (itemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        }));
      },

      updateQuantity: (itemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(itemId);
          return;
        }

        set((state) => ({
          items: state.items.map((item) => {
            if (item.id !== itemId) return item;
            const maxStock = Math.max(
              0,
              Number(item.stock_quantity ?? item.product.stock_quantity) || 0
            );
            const nextQty =
              maxStock > 0 ? Math.min(quantity, maxStock) : quantity;
            return { ...item, quantity: nextQty };
          }),
        }));
      },

      clearCart: () => {
        set({ items: [] });
      },

      getTotal: () => {
        return get().items.reduce((total, item) => {
          const unitPrice = Number(item.price ?? item.product.price) || 0;
          const qty = Number(item.quantity) || 0;
          return total + unitPrice * qty;
        }, 0);
      },

      getItemCount: () => {
        return get().items.reduce(
          (count, item) => count + (Number(item.quantity) || 0),
          0
        );
      },
    }),
    {
      name: "zapatos-cart-storage",
    }
  )
);