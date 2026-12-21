"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, ArrowRight, Heart, ShoppingBag, X } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Toast } from "@/components/ui/toast"
import { useWishlistStore } from "@/lib/store/wishlist-store"
import { useCartStore } from "@/lib/store/cart-store"
import { formatCurrency, getProductImageUrl } from "@/lib/utils"
import type { Product } from "@/lib/types/product"

export default function WishlistPage() {
  const [isMounted, setIsMounted] = useState(false)
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState("")
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { items, removeItem } = useWishlistStore()
  const addToCart = useCartStore((state) => state.addItem)

  useEffect(() => {
    setIsMounted(true)
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const triggerToast = (message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    setToastMessage(message)
    setShowToast(true)
    toastTimerRef.current = setTimeout(() => setShowToast(false), 3000)
  }

  const handleAddToCart = (product: Product) => {
    addToCart(product)
    triggerToast(`${product.name} added to cart`)
  }

  const handleRemove = (productId: string) => {
    removeItem(productId)
    triggerToast("Removed from wishlist")
  }

  if (!isMounted) {
    return (
      <div className="w-full bg-white dark:bg-[#08080A] min-h-screen" />
    )
  }

  return (
    <>
      <Toast
        message={toastMessage}
        isVisible={showToast}
        onClose={() => setShowToast(false)}
      />

      <div className="w-full bg-white dark:bg-[#08080A] transition-colors duration-500 pt-16 md:pt-24 pb-24 min-h-screen">
        <div className="max-w-6xl mx-auto px-6 lg:px-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-zinc-100 dark:border-zinc-900">
            <div>
              <Link
                href="/account"
                className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 hover:text-zinc-950 dark:text-zinc-500 dark:hover:text-white transition-colors mb-4"
              >
                <ArrowLeft className="h-3.5 w-3.5 stroke-[1.6]" />
                Back to Account
              </Link>
              <h1 className="text-2xl md:text-3xl font-black uppercase tracking-[0.2em] text-zinc-950 dark:text-white">
                Wishlist
              </h1>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500 mt-2">
                {items.length} {items.length === 1 ? "item" : "items"} saved
              </p>
            </div>

            {items.length > 0 && (
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white underline underline-offset-4 transition-colors shrink-0"
              >
                Continue Shopping
                <ArrowRight className="h-3.5 w-3.5 stroke-[1.6]" />
              </Link>
            )}
          </div>

          {/* Wishlist Content */}
          {items.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-10 border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] px-6 py-20 text-center"
            >
              <div className="inline-flex items-center justify-center h-14 w-14 border border-zinc-200 dark:border-zinc-800 mb-6">
                <Heart className="h-6 w-6 text-zinc-400 dark:text-zinc-500 stroke-[1.4]" />
              </div>
              <h2 className="text-sm font-black uppercase tracking-[0.25em] text-zinc-950 dark:text-white">
                Your Wishlist Is Empty
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 mb-8 max-w-sm mx-auto leading-relaxed">
                Save your favorite Dri-Fit pieces, tracksuits, and gear here to
                check back anytime.
              </p>
              <Button
                size="lg"
                asChild
                className="h-12 px-8 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em]"
              >
                <Link href="/shop">
                  Browse Products
                  <ArrowRight className="ml-2 h-3.5 w-3.5 stroke-[1.8]" />
                </Link>
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-10">
              {items.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="group flex flex-col border border-zinc-100 dark:border-zinc-900 bg-white dark:bg-[#0C0C10] hover:border-zinc-950 dark:hover:border-white transition-colors"
                >
                  {/* Product Image */}
                  <div className="relative overflow-hidden bg-zinc-50 dark:bg-zinc-950">
                    <Link href={`/shop/${product.slug}`} className="block">
                      <div className="aspect-[3/4] w-full overflow-hidden">
                        <div
                          className="w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                          style={{
                            backgroundImage: `url("${getProductImageUrl(product)}")`,
                          }}
                        />
                      </div>
                    </Link>

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="absolute top-3 right-3 h-8 w-8 flex items-center justify-center bg-white/95 dark:bg-[#08080A]/95 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 dark:hover:bg-white dark:hover:text-zinc-950 dark:hover:border-white transition-colors rounded-none"
                    >
                      <X className="h-3.5 w-3.5 stroke-[1.8]" />
                    </button>

                    {product.stock_quantity === 0 && (
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-zinc-950/90 dark:bg-white/90 text-white dark:text-zinc-950 text-[9px] font-mono uppercase tracking-[0.2em]">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex flex-1 flex-col p-4">
                    {product.brand && (
                      <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-zinc-400 dark:text-zinc-500">
                        {product.brand}
                      </p>
                    )}

                    <Link
                      href={`/shop/${product.slug}`}
                      className="mt-1 block"
                    >
                      <h3 className="text-xs font-black uppercase tracking-[0.12em] text-zinc-950 dark:text-white group-hover:opacity-75 transition-opacity line-clamp-2">
                        {product.name}
                      </h3>
                    </Link>

                    {product.short_description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                        {product.short_description}
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="flex items-center gap-2.5 mb-3">
                        <span className="text-xs font-mono font-bold text-zinc-950 dark:text-white">
                          {formatCurrency(product.price)}
                        </span>
                        {product.compare_at_price &&
                          product.compare_at_price > product.price && (
                            <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-600 line-through">
                              {formatCurrency(product.compare_at_price)}
                            </span>
                          )}
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        className="w-full h-10 rounded-none bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 text-[10px] font-mono font-bold uppercase tracking-[0.2em] disabled:opacity-40"
                        onClick={() => handleAddToCart(product)}
                        disabled={product.stock_quantity === 0}
                      >
                        <ShoppingBag className="mr-2 h-3.5 w-3.5 stroke-[1.8]" />
                        {product.stock_quantity === 0
                          ? "Out of Stock"
                          : "Add to Cart"}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}