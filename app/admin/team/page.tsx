"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Shield,
  Plus,
  Loader2,
  Users,
  Edit2,
  Trash2,
  X,
  Activity,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { createEmployee, getTeamMembers, updateEmployee, deleteEmployee } from "./actions"

const MASTER_ADMIN_EMAIL = "admin@zapatoscave.com"

interface LoginLog {
  id: string
  employee_email: string
  employee_name: string | null
  event_type: string
  details: string | null
  device_info: string | null
  created_at: string
}

function formatNairobiTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso))
  } catch {
    return new Date(iso).toLocaleString()
  }
}

export default function TeamManagementPage() {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isDeploying, setIsDeploying] = useState(false)
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null)
  const [team, setTeam] = useState<any[]>([])
  const [isLoadingTeam, setIsLoadingTeam] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [logs, setLogs] = useState<LoginLog[]>([])
  const [isLoadingLogs, setIsLoadingLogs] = useState(true)
  const [selectedEmailFilter, setSelectedEmailFilter] = useState<string>("all")

  const defaultForm = {
    name: "",
    email: "",
    password: "",
    perm_pricing: true,
    perm_discounts: true,
    discount_limit: 300,
    perm_inventory: true,
    perm_orders: true,
    perm_customers: false,
  }
  const [formData, setFormData] = useState(defaultForm)

  useEffect(() => {
    const verifyAndLoad = async () => {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user || (user.email || "").trim().toLowerCase() !== MASTER_ADMIN_EMAIL) {
        router.replace("/admin")
        return
      }

      setIsAuthorized(true)
      await Promise.all([loadTeam(), loadLogs()])
    }

    verifyAndLoad()
  }, [router])

  const loadTeam = async () => {
    setIsLoadingTeam(true)
    const result = await getTeamMembers()
    if (result.users) setTeam(result.users)
    setIsLoadingTeam(false)
  }

  const loadLogs = async () => {
    setIsLoadingLogs(true)
    const supabase = createClient()
    const { data } = await supabase
      .from("employee_login_logs")
      .select("id, employee_email, employee_name, event_type, details, device_info, created_at")
      .order("created_at", { ascending: false })
      .limit(50)

    setLogs((data as LoginLog[]) || [])
    setIsLoadingLogs(false)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsDeploying(true)
    setMessage(null)

    const formElementData = new FormData(e.currentTarget)

    let result
    if (editingId) {
      result = await updateEmployee(null, formElementData)
    } else {
      result = await createEmployee(null, formElementData)
    }

    if (result?.error) {
      setMessage({ type: "error", text: result.error })
    } else if (result?.success) {
      setMessage({
        type: "success",
        text: editingId
          ? "Employee profile updated successfully."
          : "Employee access provisioned successfully.",
      })
      setEditingId(null)
      setFormData(defaultForm)
      await loadTeam()
    }

    setIsDeploying(false)
  }

  const handleEditClick = (employee: any) => {
    const perms = employee.user_metadata?.permissions || {}
    setEditingId(employee.id)
    setFormData({
      name: employee.user_metadata?.name || "",
      email: employee.email || "",
      password: "",
      perm_pricing: !!perms.can_edit_pricing,
      perm_discounts: !!perms.can_edit_discounts,
      discount_limit: Number(perms.discount_limit) || 300,
      perm_inventory: !!perms.can_manage_inventory,
      perm_orders: !!perms.can_process_orders,
      perm_customers: !!perms.can_view_customers,
    })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setFormData(defaultForm)
    setMessage(null)
  }

  const handleDeleteClick = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently revoke this operative's access?")) return
    await deleteEmployee(id)
    await loadTeam()
  }

  if (!isAuthorized) {
    return null
  }

  const filteredLogs =
    selectedEmailFilter === "all"
      ? logs
      : logs.filter((log) => log.employee_email.toLowerCase() === selectedEmailFilter)

  return (
    <div className="space-y-6 sm:space-y-8 max-w-4xl mx-auto text-zinc-900">
      <div className="flex justify-between items-center border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-zinc-900">
            Team Protocol
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 font-mono mt-1">
            Provision restricted employee accounts & monitor access logs
          </p>
        </div>
        <Shield className="w-7 h-7 sm:w-8 sm:h-8 text-zinc-300 shrink-0" />
      </div>

      {/* CREATION & EDIT FORM */}
      <div className="bg-white border border-gray-200 shadow-sm p-4 sm:p-6 relative">
        {editingId && (
          <button
            onClick={cancelEdit}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <h2 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 mb-6">
          {editingId ? "Update Access Profile" : "Deploy New Access Profile"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {editingId && <input type="hidden" name="id" value={editingId} />}

          {message && (
            <div
              className={`p-3 text-xs font-mono font-bold uppercase tracking-wide ${
                message.type === "error"
                  ? "bg-red-50 text-red-600 border border-red-200"
                  : "bg-green-50 text-green-700 border border-green-200"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Operative Name
              </label>
              <Input
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Sarah"
                className="rounded-none h-11 bg-zinc-50 border-zinc-200"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Zapatos Email
              </label>
              <Input
                name="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                type="email"
                placeholder="sarah@zapatoscave.com"
                className="rounded-none h-11 bg-zinc-50 border-zinc-200 disabled:opacity-50"
                required
                disabled={!!editingId}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {editingId ? "Reset Password (Optional)" : "Temporary Password"}
            </label>
            <Input
              name="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              type="text"
              placeholder={
                editingId ? "Leave blank to keep current password" : "Set a secure starting password"
              }
              minLength={6}
              className="rounded-none h-11 bg-zinc-50 border-zinc-200"
              required={!editingId}
            />
          </div>

          <div className="pt-6 mt-6 border-t border-zinc-100">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-950 block mb-4">
              Module Access Rights
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-4 border border-zinc-200 bg-zinc-50 cursor-pointer hover:border-zinc-400 transition-colors">
                <input
                  type="checkbox"
                  name="perm_pricing"
                  checked={formData.perm_pricing}
                  onChange={(e) => setFormData({ ...formData, perm_pricing: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-black"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-zinc-950">
                    Core Pricing
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Allow permanent editing of product base prices and margins.
                  </div>
                </div>
              </label>

              <div className="flex flex-col gap-3 p-4 border border-zinc-200 bg-zinc-50 hover:border-zinc-400 transition-colors">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="perm_discounts"
                    checked={formData.perm_discounts}
                    onChange={(e) =>
                      setFormData({ ...formData, perm_discounts: e.target.checked })
                    }
                    className="mt-1 w-4 h-4 accent-black"
                  />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-zinc-950">
                      Sales & Discounts
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-1">
                      Allow application of temporary sales and markdowns.
                    </div>
                  </div>
                </label>

                {formData.perm_discounts && (
                  <div className="ml-7 mt-2 pt-3 border-t border-zinc-200">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-2">
                      Max Discount Limit (KES)
                    </label>
                    <Input
                      name="discount_limit"
                      type="number"
                      value={formData.discount_limit}
                      onChange={(e) =>
                        setFormData({ ...formData, discount_limit: Number(e.target.value) })
                      }
                      className="rounded-none h-9 bg-white border-zinc-200 text-xs w-full max-w-[200px]"
                      min="0"
                    />
                  </div>
                )}
              </div>

              <label className="flex items-start gap-3 p-4 border border-zinc-200 bg-zinc-50 cursor-pointer hover:border-zinc-400 transition-colors">
                <input
                  type="checkbox"
                  name="perm_inventory"
                  checked={formData.perm_inventory}
                  onChange={(e) =>
                    setFormData({ ...formData, perm_inventory: e.target.checked })
                  }
                  className="mt-1 w-4 h-4 accent-black"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-zinc-950">
                    Inventory & Limits
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Allow adjustments to physical stock quantities.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-zinc-200 bg-zinc-50 cursor-pointer hover:border-zinc-400 transition-colors">
                <input
                  type="checkbox"
                  name="perm_orders"
                  checked={formData.perm_orders}
                  onChange={(e) => setFormData({ ...formData, perm_orders: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-black"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-zinc-950">
                    Order Fulfillment
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Allow processing and dispatching of orders.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-zinc-200 bg-zinc-50 cursor-pointer hover:border-zinc-400 transition-colors">
                <input
                  type="checkbox"
                  name="perm_customers"
                  checked={formData.perm_customers}
                  onChange={(e) =>
                    setFormData({ ...formData, perm_customers: e.target.checked })
                  }
                  className="mt-1 w-4 h-4 accent-black"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-zinc-950">
                    Customer Data
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">
                    Allow access to sensitive client contact details.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-4 sm:pt-6">
            <Button
              type="submit"
              disabled={isDeploying}
              className="w-full h-12 bg-black text-white hover:bg-zinc-800 rounded-none uppercase tracking-widest text-xs font-bold transition-all"
            >
              {isDeploying ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />{" "}
                  {editingId ? "Updating..." : "Provisioning..."}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {editingId ? (
                    <>
                      <Edit2 className="w-4 h-4" /> Update Operative Profile
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" /> Grant Employee Access
                    </>
                  )}
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* ACTIVE TEAM ROSTER */}
      <div className="bg-white border border-gray-200 shadow-sm p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4 sm:mb-6">
          <Users className="h-4 w-4 text-zinc-400" />
          <h2 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
            Active Operatives
          </h2>
        </div>

        {/* MOBILE CARD VIEW (< md) */}
        <div className="md:hidden divide-y divide-zinc-100">
          {isLoadingTeam ? (
            <div className="py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest">
              Loading roster...
            </div>
          ) : team.length === 0 ? (
            <div className="py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest">
              No active employees found.
            </div>
          ) : (
            team.map((employee) => {
              const perms = employee.user_metadata?.permissions || {}
              const activePermsCount = Object.values(perms).filter(Boolean).length

              return (
                <div key={employee.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-black uppercase text-xs text-zinc-950 truncate">
                      {employee.user_metadata?.name || "Unknown"}
                    </div>
                    <div className="text-xs text-zinc-500 truncate">{employee.email}</div>
                    <div className="font-mono text-[10px] text-zinc-400 mt-1">
                      {activePermsCount} Modules • Added{" "}
                      {new Date(employee.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleEditClick(employee)}
                      className="p-2 text-zinc-500 hover:text-blue-600 transition-colors"
                      aria-label="Edit Profile"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(employee.id)}
                      className="p-2 text-zinc-500 hover:text-red-600 transition-colors"
                      aria-label="Revoke Access"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* DESKTOP TABLE VIEW (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-zinc-50 text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3 font-bold">Name</th>
                <th className="px-4 py-3 font-bold">Email</th>
                <th className="px-4 py-3 font-bold">Created</th>
                <th className="px-4 py-3 font-bold">Permissions</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs font-medium text-zinc-700">
              {isLoadingTeam ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest"
                  >
                    Loading roster...
                  </td>
                </tr>
              ) : team.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest"
                  >
                    No active employees found.
                  </td>
                </tr>
              ) : (
                team.map((employee) => {
                  const perms = employee.user_metadata?.permissions || {}
                  const activePermsCount = Object.values(perms).filter(Boolean).length

                  return (
                    <tr key={employee.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-4 py-4 font-black uppercase text-zinc-950">
                        {employee.user_metadata?.name || "Unknown"}
                      </td>
                      <td className="px-4 py-4 text-zinc-500">{employee.email}</td>
                      <td className="px-4 py-4 font-mono text-[10px] text-zinc-400">
                        {new Date(employee.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-4 font-mono text-[10px] text-zinc-500">
                        {activePermsCount} Active Modules
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEditClick(employee)}
                            className="p-2 text-zinc-400 hover:text-blue-600 transition-colors"
                            aria-label="Edit Profile"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(employee.id)}
                            className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                            aria-label="Revoke Access"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EMPLOYEE LOGIN ACTIVITY LOG (MASTER ADMIN ONLY) */}
      <div className="bg-white border border-gray-200 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-zinc-400" />
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                Employee Login Log
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Visible only to {MASTER_ADMIN_EMAIL} • East Africa Time (EAT)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedEmailFilter}
              onChange={(e) => setSelectedEmailFilter(e.target.value)}
              className="h-9 px-3 border border-zinc-200 bg-white text-zinc-900 text-xs font-mono focus:outline-none focus:border-zinc-900"
            >
              <option value="all">All Operatives</option>
              {team.map((emp) => (
                <option key={emp.id} value={(emp.email || "").toLowerCase()}>
                  {emp.user_metadata?.name || emp.email}
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadLogs}
              disabled={isLoadingLogs}
              className="rounded-none h-9 bg-white text-zinc-900 border-zinc-200 hover:bg-zinc-50 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isLoadingLogs ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* MOBILE CARD VIEW (< md) */}
        <div className="md:hidden divide-y divide-zinc-100">
          {isLoadingLogs ? (
            <div className="py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest">
              Loading access logs...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest">
              No employee logins recorded yet.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black uppercase text-xs text-zinc-950 truncate">
                    {log.employee_name || log.employee_email.split("@")[0]}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono uppercase font-bold bg-green-50 text-green-700 border border-green-200 shrink-0">
                    {log.event_type}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 truncate">{log.employee_email}</p>
                <p className="font-mono text-[10px] text-zinc-500">
                  {log.device_info || "Unknown Device"}
                </p>
                <p className="font-mono text-[10px] text-zinc-400">
                  {formatNairobiTime(log.created_at)}
                </p>
              </div>
            ))
          )}
        </div>

        {/* DESKTOP TABLE VIEW (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-zinc-50 text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3 font-bold">Operative</th>
                <th className="px-4 py-3 font-bold">Event</th>
                <th className="px-4 py-3 font-bold">Device / Browser</th>
                <th className="px-4 py-3 font-bold">Route</th>
                <th className="px-4 py-3 font-bold text-right">Time (EAT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs font-medium text-zinc-700">
              {isLoadingLogs ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest"
                  >
                    Loading access logs...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-zinc-400 font-mono text-[10px] uppercase tracking-widest"
                  >
                    No employee logins recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-black uppercase text-zinc-950">
                        {log.employee_name || log.employee_email.split("@")[0]}
                      </div>
                      <div className="text-[11px] text-zinc-500">{log.employee_email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 text-[10px] font-mono uppercase font-bold bg-green-50 text-green-700 border border-green-200">
                        {log.event_type}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-zinc-600">
                      {log.device_info || "Unknown Device"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-zinc-500">
                      {log.details || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[11px] text-zinc-500">
                      {formatNairobiTime(log.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}