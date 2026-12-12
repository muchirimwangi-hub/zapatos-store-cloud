"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Save, Shield, Lock, Store, Globe, Copy, Check, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"

const FEED_URL = "https://www.zapatoscave.com/feed.xml"
const SITEMAP_URL = "https://www.zapatoscave.com/sitemap.xml"

export default function AdminSettingsPage() {
  const [user, setUser] = useState<{ email: string; full_name: string } | null>(null)
  const [newName, setNewName] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error"
    text: string
  } | null>(null)

  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const supabase = createClient()
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()
      if (authUser) {
        const name = authUser.user_metadata?.full_name || "Muchiri Mwangi"
        setUser({ email: authUser.email || "", full_name: name })
        setNewName(name)
      }
    }
    load()
  }, [])

  const handleSaveProfile = async () => {
    setIsSaving(true)
    const supabase = createClient()
    await supabase.auth.updateUser({
      data: { full_name: newName.trim() },
    })
    setIsSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleUpdatePassword = async () => {
    setPasswordMessage(null)

    if (newPassword.length < 6) {
      setPasswordMessage({ type: "error", text: "Password must be at least 6 characters." })
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: "error", text: "Passwords do not match." })
      return
    }

    setIsUpdatingPassword(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setIsUpdatingPassword(false)

    if (error) {
      setPasswordMessage({ type: "error", text: error.message })
      return
    }

    setNewPassword("")
    setConfirmPassword("")
    setPasswordMessage({ type: "success", text: "Password updated successfully." })
    setTimeout(() => setPasswordMessage(null), 4000)
  }

  const handleCopy = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  return (
    <div className="max-w-3xl space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your admin account, store profile, and Merchant Center feeds
        </p>
      </div>

      {/* Admin Profile */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white text-zinc-900 rounded-lg border border-gray-200 p-4 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-zapatos-gold/10 rounded-lg shrink-0">
            <Shield className="h-5 w-5 text-zapatos-gold" />
          </div>
          <div>
            <h2 className="text-lg font-medium text-gray-900">Admin Profile</h2>
            <p className="text-xs text-gray-500">Account identity used across Zapatos HQ</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Email</label>
            <Input
              value={user?.email || ""}
              disabled
              className="bg-gray-50 text-gray-500 border-gray-200"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Display Name</label>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Your name"
              className="bg-white text-gray-900 border-gray-300 placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="bg-zinc-900 text-white hover:bg-zinc-800"
          >
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save Profile"}
          </Button>
          {saved && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-sm font-medium text-green-600"
            >
              Saved successfully
            </motion.span>
          )}
        </div>
      </motion.div>

      {/* Security / Password */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-white text-zinc-900 rounded-lg border border-gray-200 p-4 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-lg shrink-0">
            <Lock className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-medium text-gray-900">Security</h2>
            <p className="text-xs text-gray-500">Update your Zapatos HQ login password</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">New Password</label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="bg-white text-gray-900 border-gray-300 placeholder:text-gray-400"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Confirm Password</label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="bg-white text-gray-900 border-gray-300 placeholder:text-gray-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={handleUpdatePassword}
            disabled={isUpdatingPassword || (!newPassword && !confirmPassword)}
            variant="outline"
            className="bg-white text-gray-900 border-gray-300 hover:bg-gray-50"
          >
            {isUpdatingPassword ? "Updating..." : "Update Password"}
          </Button>
          {passwordMessage && (
            <span
              className={`text-sm font-medium ${
                passwordMessage.type === "success" ? "text-green-600" : "text-red-600"
              }`}
            >
              {passwordMessage.text}
            </span>
          )}
        </div>
      </motion.div>

      {/* Store Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white text-zinc-900 rounded-lg border border-gray-200 p-4 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/10 rounded-lg shrink-0">
            <Store className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-medium text-gray-900">Store Information</h2>
            <p className="text-xs text-gray-500">Active storefront configuration and policies</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">Store Name</p>
            <p className="font-medium text-gray-900 mt-0.5">Zapatos Cave</p>
          </div>
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">Currency & Region</p>
            <p className="font-medium text-gray-900 mt-0.5">KES (KSH) — Kenya</p>
          </div>
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">Physical Retail Shop</p>
            <p className="font-medium text-gray-900 mt-0.5">
              Lams Building, Shop No. 06, Kenyatta Ave, Nakuru
            </p>
          </div>
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">WhatsApp Order Desk</p>
            <p className="font-medium text-gray-900 mt-0.5">+254 720 383 601</p>
          </div>
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">Accepted Payments</p>
            <p className="font-medium text-gray-900 mt-0.5">
              M-Pesa Paybill / Till, Equity Bank, Card
            </p>
          </div>
          <div className="p-3 rounded-md bg-gray-50 border border-gray-100">
            <p className="text-xs text-gray-500">Exchange Policy</p>
            <p className="font-medium text-gray-900 mt-0.5">
              3-day goods-for-goods exchange
            </p>
          </div>
        </div>
      </motion.div>

      {/* SEO & Google Merchant Center Feeds */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white text-zinc-900 rounded-lg border border-gray-200 p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/10 rounded-lg shrink-0">
            <Globe className="h-5 w-5 text-purple-600" />
          </div>
          <div>
            <h2 className="text-lg font-medium text-gray-900">Google Merchant & SEO Endpoints</h2>
            <p className="text-xs text-gray-500">
              Live XML feeds synced automatically with your Supabase catalog
            </p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          {[
            { key: "feed", label: "Google Merchant Center Feed", url: FEED_URL },
            { key: "sitemap", label: "Search Console XML Sitemap", url: SITEMAP_URL },
          ].map((item) => (
            <div
              key={item.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-md bg-gray-50 border border-gray-100"
            >
              <div className="min-w-0">
                <p className="text-xs text-gray-500">{item.label}</p>
                <p className="font-mono text-xs text-gray-900 truncate mt-0.5">{item.url}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy(item.key, item.url)}
                  className="bg-white text-gray-900 border-gray-300 hover:bg-gray-100 h-8 px-2.5 text-xs"
                >
                  {copiedKey === item.key ? (
                    <>
                      <Check className="h-3.5 w-3.5 mr-1 text-green-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      Copy
                    </>
                  )}
                </Button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-gray-300 bg-white text-gray-900 hover:bg-gray-100 text-xs font-medium"
                >
                  <ExternalLink className="h-3.5 w-3.5 mr-1" />
                  Open
                </a>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}