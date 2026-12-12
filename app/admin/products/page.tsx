"use client"
import React, { useState, useEffect } from "react"
import { ChevronDown, ChevronUp, ArrowUp, ArrowDown, Edit, Trash2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency } from "@/lib/utils"

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [inventorySort, setInventorySort] = useState<"default" | "asc" | "desc">("default")

  const loadData = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("products")
      .select("*, product_variants(*)")
      .order("created_at", { ascending: false })

    setProducts(data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    const newStatus = !currentStatus
    const supabase = createClient()

    setProducts(products.map((p) => (p.id === id ? { ...p, is_active: newStatus } : p)))

    const { error } = await supabase.from("products").update({ is_active: newStatus }).eq("id", id)
    if (error) {
      console.error("Failed to toggle status", error)
      setProducts(products.map((p) => (p.id === id ? { ...p, is_active: currentStatus } : p)))
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure? This will delete the product and all variants.")) return

    const supabase = createClient()
    await supabase.from("product_variants").delete().eq("product_id", id)
    await supabase.from("products").delete().eq("id", id)
    setProducts(products.filter((p) => p.id !== id))
  }

  const toggleExpanded = (id: string) => {
    const next = new Set(expandedRows)
    next.has(id) ? next.delete(id) : next.add(id)
    setExpandedRows(next)
  }

  const handleSortDirection = (direction: "asc" | "desc") => {
    setInventorySort((prev) => (prev === direction ? "default" : direction))
  }

  const getProductUnits = (product: any) => {
    return (product.product_variants || []).reduce((acc: number, v: any) => {
      if (v.bundle_parent_id) {
        for (const p of products) {
          const parentVar = (p.product_variants || []).find(
            (pv: any) => pv.id === v.bundle_parent_id
          )
          if (parentVar) {
            return acc + (parseInt(parentVar.stock_quantity) || 0)
          }
        }
      }
      return acc + (parseInt(v.stock_quantity) || 0)
    }, 0)
  }

  const filtered = products.filter((p) => {
    if (!search.trim()) return true

    const searchTerms = search.toLowerCase().trim().split(/\s+/).filter(Boolean)

    const allProductText: string[] = [
      p.name || "",
      p.category || "",
      p.description || "",
      ...(p.product_variants || []).flatMap((v: any) => [
        v.sku || "",
        ...(v.attributes ? Object.values(v.attributes).map((val) => String(val)) : []),
        JSON.stringify(v),
      ]),
    ]

    const masterString = allProductText
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")

    return searchTerms.every((term) => {
      const cleanTerm = term.replace(/[^a-z0-9]/g, "")
      return (
        masterString.includes(cleanTerm) ||
        masterString.includes(`${cleanTerm}s`) ||
        (cleanTerm.endsWith("s") && masterString.includes(cleanTerm.slice(0, -1)))
      )
    })
  })

  const sortedProducts = [...filtered].sort((a, b) => {
    if (inventorySort === "default") return 0
    const diff = getProductUnits(a) - getProductUnits(b)
    return inventorySort === "asc" ? diff : -diff
  })

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto text-zinc-900">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-zinc-900">
          Product Pipeline
        </h1>
        <Button
          asChild
          className="w-full sm:w-auto rounded-none bg-black text-white hover:bg-zinc-800 font-bold uppercase tracking-widest text-xs h-11 px-6"
        >
          <Link href="/admin/products/new">Deploy New Product</Link>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by Title or SKU String..."
          className="w-full sm:max-w-md bg-white text-zinc-900 placeholder:text-zinc-400 rounded-none border-zinc-200 h-11 text-sm"
        />

        {/* MOBILE INVENTORY SORT BAR (< md) */}
        <div className="md:hidden flex items-center justify-between bg-white border border-zinc-200 px-3 h-10 text-xs font-mono text-zinc-600">
          <span className="uppercase tracking-widest text-[10px] text-zinc-400">
            Global Inventory
          </span>
          <div className="inline-flex items-center border border-zinc-200 bg-white">
            <button
              type="button"
              onClick={() => handleSortDirection("asc")}
              aria-label="Sort Lowest to Highest"
              className={`px-2.5 py-1 flex items-center gap-1 text-[10px] uppercase transition-colors ${
                inventorySort === "asc"
                  ? "bg-black text-white font-bold"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <ArrowUp className="w-3 h-3" /> Low
            </button>
            <button
              type="button"
              onClick={() => handleSortDirection("desc")}
              aria-label="Sort Highest to Lowest"
              className={`px-2.5 py-1 border-l border-zinc-200 flex items-center gap-1 text-[10px] uppercase transition-colors ${
                inventorySort === "desc"
                  ? "bg-black text-white font-bold"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <ArrowDown className="w-3 h-3" /> High
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE CARD LAYOUT (< md) */}
      <div className="md:hidden space-y-3">
        {sortedProducts.map((product) => {
          const isActive = product.is_active !== false
          const totalUnits = getProductUnits(product)
          const isExpanded = expandedRows.has(product.id)

          return (
            <div
              key={product.id}
              className="bg-white text-zinc-900 border border-gray-200 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="font-bold text-sm text-zinc-900 uppercase tracking-tight leading-snug">
                  {product.name}
                </div>
                <button
                  onClick={() => handleToggleActive(product.id, isActive)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest transition-colors ${
                    isActive
                      ? "bg-green-100 text-green-700 hover:bg-green-200"
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                  }`}
                >
                  {isActive ? "Active" : "Draft"}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  onClick={() => toggleExpanded(product.id)}
                  className="flex items-center gap-1.5 text-xs font-mono text-zinc-600 hover:text-black"
                >
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                  <span>{totalUnits} Units</span>
                  <span className="text-zinc-400">
                    ({product.product_variants?.length || 0} vars)
                  </span>
                </button>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    asChild
                    className="hover:bg-zinc-100 rounded-none h-8 w-8 text-zinc-600"
                  >
                    <Link href={`/admin/products/edit/${product.id}`}>
                      <Edit className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-none h-8 w-8"
                    onClick={() => handleDelete(product.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {isExpanded && (
                <div className="pt-2 border-t border-zinc-200 bg-zinc-50 p-3 space-y-2">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                    Variant Sub-Matrix
                  </div>
                  {product.product_variants?.map((v: any) => (
                    <div
                      key={v.id}
                      className="bg-white border border-zinc-200/70 p-2.5 text-xs space-y-1"
                    >
                      <div className="font-semibold uppercase text-zinc-800">
                        {Object.values(v.attributes || {}).join(" / ") || "Standard"}
                      </div>
                      <div className="font-mono text-[10px] text-zinc-400 break-all">{v.sku}</div>
                      <div className="flex items-center justify-between pt-1 font-mono text-xs">
                        <div>
                          {Number(product.compare_at_price || v.compare_at_price || 0) > 0 && (
                            <span className="line-through text-red-400 mr-2 text-[10px]">
                              {formatCurrency(
                                Number(product.compare_at_price || v.compare_at_price)
                              )}
                            </span>
                          )}
                          <span
                            className={
                              Number(product.compare_at_price || v.compare_at_price || 0) > 0
                                ? "text-green-600 font-bold"
                                : "text-zinc-700"
                            }
                          >
                            {formatCurrency(v.price)}
                          </span>
                        </div>
                        <span
                          className={
                            v.stock_quantity > 0
                              ? "text-green-600 font-bold"
                              : "text-red-500 font-bold"
                          }
                        >
                          {v.stock_quantity} IN STOCK
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* DESKTOP TABLE LAYOUT (>= md) */}
      <div className="hidden md:block bg-white text-zinc-900 border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-left text-[11px] uppercase tracking-widest text-zinc-500 font-mono">
              <th className="p-4 w-12"></th>
              <th className="p-4">Identity</th>
              <th className="p-4 text-center">Status</th>
              <th className="p-4">
                <div className="inline-flex items-center gap-2">
                  <span>Global Inventory</span>
                  <div className="inline-flex items-center border border-zinc-200 bg-white">
                    <button
                      type="button"
                      onClick={() => handleSortDirection("asc")}
                      title="Sort Lowest to Highest"
                      aria-label="Sort Global Inventory Lowest to Highest"
                      className={`p-1 transition-colors ${
                        inventorySort === "asc"
                          ? "bg-black text-white"
                          : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100"
                      }`}
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSortDirection("desc")}
                      title="Sort Highest to Lowest"
                      aria-label="Sort Global Inventory Highest to Lowest"
                      className={`p-1 border-l border-zinc-200 transition-colors ${
                        inventorySort === "desc"
                          ? "bg-black text-white"
                          : "text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100"
                      }`}
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {sortedProducts.map((product) => {
              const isActive = product.is_active !== false

              return (
                <React.Fragment key={product.id}>
                  <tr className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <button
                        onClick={() => toggleExpanded(product.id)}
                        className="text-zinc-400 hover:text-black transition-colors"
                      >
                        {expandedRows.has(product.id) ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                    <td className="p-4 font-bold text-zinc-900 uppercase tracking-tight">
                      {product.name}
                    </td>

                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleActive(product.id, isActive)}
                        className={`px-3 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest transition-colors ${
                          isActive
                            ? "bg-green-100 text-green-700 hover:bg-green-200"
                            : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                        }`}
                      >
                        {isActive ? "Active" : "Draft"}
                      </button>
                    </td>

                    <td className="p-4 font-mono text-zinc-600">
                      {getProductUnits(product)} Units
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          className="hover:bg-zinc-100 rounded-none h-8 w-8 text-zinc-500"
                        >
                          <Link href={`/admin/products/edit/${product.id}`}>
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded-none h-8 w-8"
                          onClick={() => handleDelete(product.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {expandedRows.has(product.id) && (
                    <tr>
                      <td colSpan={5} className="bg-zinc-50/80 p-0 border-b border-gray-200">
                        <div className="p-4 pl-12 space-y-1">
                          <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-3">
                            Variant Sub-Matrix
                          </div>
                          {product.product_variants?.map((v: any) => (
                            <div
                              key={v.id}
                              className="flex justify-between items-center py-2 border-b border-zinc-200/50 last:border-0 text-xs hover:bg-white px-3 rounded transition-colors"
                            >
                              <span className="font-semibold uppercase tracking-wide text-zinc-700">
                                {Object.values(v.attributes || {}).join(" / ")}
                                <span className="ml-2 font-mono text-[10px] text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-full">
                                  {v.sku}
                                </span>
                              </span>
                              <span className="font-mono text-zinc-600">
                                {Number(product.compare_at_price || v.compare_at_price || 0) >
                                  0 && (
                                  <span className="line-through text-red-400 mr-2 text-[10px]">
                                    {formatCurrency(
                                      Number(product.compare_at_price || v.compare_at_price)
                                    )}
                                  </span>
                                )}
                                <span
                                  className={
                                    Number(product.compare_at_price || v.compare_at_price || 0) > 0
                                      ? "text-green-600 font-bold"
                                      : ""
                                  }
                                >
                                  {formatCurrency(v.price)}
                                </span>
                                <span className="mx-2 text-zinc-300">|</span>
                                <span
                                  className={
                                    v.stock_quantity > 0
                                      ? "text-green-600 font-bold"
                                      : "text-red-500 font-bold"
                                  }
                                >
                                  {v.stock_quantity} IN STOCK
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}