"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import type { DiscountRecord } from "@/lib/discounts"

const MASTER_ADMIN_EMAIL = "admin@zapatoscave.com"

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`
}

function nowDatetimeLocal(): string {
  return toDatetimeLocalValue(new Date().toISOString())
}

function formatNairobi(iso: string | null): string {
  if (!iso) return "No expiry"
  return new Date(iso).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function getStatus(d: DiscountRecord): { label: string; className: string } {
  const now = new Date()
  if (!d.is_active) {
    return { label: "Paused", className: "bg-neutral-100 text-neutral-600" }
  }
  if (now < new Date(d.starts_at)) {
    return { label: "Scheduled", className: "bg-blue-50 text-blue-700" }
  }
  if (d.expires_at && now > new Date(d.expires_at)) {
    return { label: "Expired", className: "bg-rose-50 text-rose-700" }
  }
  if (d.usage_limit !== null && d.used_count >= d.usage_limit) {
    return { label: "Limit Reached", className: "bg-amber-50 text-amber-700" }
  }
  return { label: "Active", className: "bg-emerald-50 text-emerald-700" }
}

interface FormState {
  code: string
  name: string
  discount_percent: string
  min_order_kes: string
  max_discount_kes: string
  usage_limit: string
  starts_at: string
  expires_at: string
  is_active: boolean
}

const emptyForm = (): FormState => ({
  code: "",
  name: "",
  discount_percent: "",
  min_order_kes: "0",
  max_discount_kes: "",
  usage_limit: "",
  starts_at: nowDatetimeLocal(),
  expires_at: "",
  is_active: true,
})

export default function AdminDiscountsPage() {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const getAuthHeaders = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }, [])

  const loadDiscounts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch("/api/admin/discounts", { headers, cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to load discount codes.")
      setDiscounts(json.discounts ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load discount codes.")
    } finally {
      setLoading(false)
    }
  }, [getAuthHeaders])

  useEffect(() => {
    let active = true

    async function verifyAccess() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!active) return

      if (!user) {
        router.replace("/admin/login")
        return
      }

      const email = (user.email || "").trim().toLowerCase()
      if (email !== MASTER_ADMIN_EMAIL) {
        router.replace("/admin")
        return
      }

      setIsAuthorized(true)
      await loadDiscounts()
    }

    verifyAccess()
    return () => {
      active = false
    }
  }, [router, loadDiscounts])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(null)

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      discount_percent: Number(form.discount_percent),
      min_order_kes: form.min_order_kes === "" ? 0 : Number(form.min_order_kes),
      max_discount_kes: form.max_discount_kes === "" ? null : Number(form.max_discount_kes),
      usage_limit: form.usage_limit === "" ? null : Number(form.usage_limit),
      starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : new Date().toISOString(),
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
      is_active: form.is_active,
    }

    try {
      const headers = await getAuthHeaders()
      const url = editingId ? `/api/admin/discounts/${editingId}` : "/api/admin/discounts"
      const method = editingId ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Could not save discount code.")

      setSuccess(editingId ? `Updated ${json.discount.code}.` : `Created ${json.discount.code}.`)
      setEditingId(null)
      setForm(emptyForm())
      await loadDiscounts()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save discount code.")
    } finally {
      setSaving(false)
    }
  }

  function startEdit(d: DiscountRecord) {
    setEditingId(d.id)
    setError(null)
    setSuccess(null)
    setForm({
      code: d.code,
      name: d.name,
      discount_percent: String(d.discount_percent),
      min_order_kes: String(d.min_order_kes),
      max_discount_kes: d.max_discount_kes === null ? "" : String(d.max_discount_kes),
      usage_limit: d.usage_limit === null ? "" : String(d.usage_limit),
      starts_at: toDatetimeLocalValue(d.starts_at),
      expires_at: toDatetimeLocalValue(d.expires_at),
      is_active: d.is_active,
    })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function toggleActive(d: DiscountRecord) {
    setError(null)
    setSuccess(null)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch(`/api/admin/discounts/${d.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ is_active: !d.is_active }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to update status.")
      await loadDiscounts()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update status.")
    }
  }

  async function handleDelete(d: DiscountRecord) {
    if (!window.confirm(`Delete discount code "${d.code}"? This cannot be undone.`)) return
    setError(null)
    setSuccess(null)
    try {
      const headers = await getAuthHeaders()
      const res = await fetch(`/api/admin/discounts/${d.id}`, {
        method: "DELETE",
        headers,
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to delete code.")
      if (editingId === d.id) {
        setEditingId(null)
        setForm(emptyForm())
      }
      setSuccess(`Deleted ${d.code}.`)
      await loadDiscounts()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete code.")
    }
  }

  async function copyCode(d: DiscountRecord) {
    await navigator.clipboard.writeText(d.code)
    setCopiedId(d.id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  if (!isAuthorized) return null

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-lg font-bold tracking-wider uppercase text-neutral-900">
          Discount Codes
        </h1>
        <p className="text-sm text-neutral-500 mt-1">
          Percentage discounts apply to the goods subtotal only — courier and shipping fees are never discounted. Promo codes cannot stack with holiday sales.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Create / Edit form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-neutral-200 rounded-xl p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-wider uppercase text-neutral-800">
            {editingId ? `Editing ${form.code || "Code"}` : "Create New Code"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null)
                setForm(emptyForm())
              }}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Checkout Code *
            </span>
            <input
              type="text"
              required
              placeholder="e.g. brian@20"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Campaign / Name *
            </span>
            <input
              type="text"
              required
              placeholder="e.g. Brian 20% Promo"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Discount % (1–100) *
            </span>
            <input
              type="number"
              required
              min={1}
              max={100}
              step={1}
              placeholder="20"
              value={form.discount_percent}
              onChange={(e) => setForm({ ...form, discount_percent: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Starts At (EAT) *
            </span>
            <input
              type="datetime-local"
              required
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Expires At (Optional)
            </span>
            <input
              type="datetime-local"
              value={form.expires_at}
              onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Usage Limit (Optional)
            </span>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Unlimited"
              value={form.usage_limit}
              onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Min Goods Order (KSH)
            </span>
            <input
              type="number"
              min={0}
              step={1}
              value={form.min_order_kes}
              onChange={(e) => setForm({ ...form, min_order_kes: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
              Max Discount Cap (KSH)
            </span>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="No cap"
              value={form.max_discount_kes}
              onChange={(e) => setForm({ ...form, max_discount_kes: e.target.value })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900"
            />
          </label>

          <label className="flex items-center gap-2 pt-6 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 rounded border-neutral-300 accent-neutral-900"
            />
            <span className="text-sm text-neutral-700">Active immediately</span>
          </label>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-neutral-900 text-white px-5 py-2.5 text-sm font-semibold tracking-wide hover:bg-neutral-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Save Changes" : "Create Discount Code"}
          </button>
        </div>
      </form>

      {/* Codes list */}
      <div className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-wider uppercase text-neutral-800">
            All Discount Codes ({discounts.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-neutral-500">Loading discount codes...</div>
        ) : discounts.length === 0 ? (
          <div className="p-8 text-sm text-neutral-500">
            No discount codes yet. Create your first one above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-3">Code / Name</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Rules</th>
                  <th className="px-4 py-3">Window (EAT)</th>
                  <th className="px-4 py-3">Uses</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {discounts.map((d) => {
                  const status = getStatus(d)
                  return (
                    <tr key={d.id} className="hover:bg-neutral-50/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-neutral-900">{d.code}</span>
                          <button
                            type="button"
                            onClick={() => copyCode(d)}
                            className="text-xs text-neutral-400 hover:text-neutral-900"
                          >
                            {copiedId === d.id ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <div className="text-xs text-neutral-500 mt-0.5">{d.name}</div>
                      </td>
                      <td className="px-4 py-4 font-semibold text-neutral-900">
                        {d.discount_percent}% off
                        {d.max_discount_kes !== null && (
                          <div className="text-xs font-normal text-neutral-500">
                            Cap: KSH {d.max_discount_kes.toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs text-neutral-600">
                        {d.min_order_kes > 0
                          ? `Min KSH ${d.min_order_kes.toLocaleString()}`
                          : "No min order"}
                      </td>
                      <td className="px-4 py-4 text-xs text-neutral-600 space-y-0.5">
                        <div>Start: {formatNairobi(d.starts_at)}</div>
                        <div>End: {formatNairobi(d.expires_at)}</div>
                      </td>
                      <td className="px-4 py-4 font-mono text-neutral-800">
                        {d.used_count} / {d.usage_limit ?? "∞"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap space-x-3 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => startEdit(d)}
                          className="text-neutral-700 hover:text-neutral-900"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(d)}
                          className="text-neutral-700 hover:text-neutral-900"
                        >
                          {d.is_active ? "Pause" : "Resume"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(d)}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}