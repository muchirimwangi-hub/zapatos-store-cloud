"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowRight, Eye, EyeOff, Activity, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { createClient } from "@/lib/supabase/client"
import { SITE_CONFIG } from "@/lib/site-config"

export default function SignUpPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      setIsLoading(false)
      return
    }

    const supabase = createClient()
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setIsLoading(false)
      return
    }

    if (data.user && !data.session) {
      setSuccess(true)
      setIsLoading(false)
      return
    }

    router.push("/account")
    router.refresh()
  }

  if (success) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center px-6 bg-white dark:bg-[#08080A] text-zinc-950 dark:text-white">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0C0C10] p-10 space-y-6"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 bg-black dark:bg-white text-white dark:text-black">
            <ShieldCheck className="h-6 w-6 stroke-[1.5]" />
          </div>
          <h1 className="text-2xl font-black uppercase tracking-tighter">
            Check Your Email
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            We sent a confirmation link to <strong className="text-zinc-950 dark:text-white">{email}</strong>. Click it to activate your {SITE_CONFIG.name} account.
          </p>
          <Button
            variant="outline"
            className="w-full h-11 rounded-none border-zinc-300 dark:border-zinc-700 text-xs font-black uppercase tracking-widest"
            asChild
          >
            <Link href="/signin">Back to Sign In</Link>
          </Button>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-20 pb-20 md:pb-0 flex bg-white dark:bg-[#08080A] text-zinc-950 dark:text-white transition-colors duration-500">
      {/* Left — Athletic Visual Panel */}
      <div className="hidden lg:flex flex-1 relative bg-zinc-950 items-center justify-center overflow-hidden border-r border-zinc-900">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=2070&auto=format&fit=crop')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
          className="relative z-10 text-center px-12 space-y-6"
        >
          <div className="inline-flex items-center justify-center w-14 h-14 border border-white/20">
            <Activity className="h-6 w-6 text-white stroke-[1.5]" />
          </div>
          <h2 className="text-4xl xl:text-5xl font-black uppercase tracking-tighter text-white leading-[0.95]">
            There Is No
            <br />
            <span className="text-zinc-400">Finish Line.</span>
          </h2>
          <p className="text-zinc-400 text-xs font-mono uppercase tracking-[0.2em] max-w-sm mx-auto leading-relaxed">
            Create an account to track orders, save your Athletic Blueprint, and speed up checkout.
          </p>
        </motion.div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center space-y-2">
            <Link href="/" className="inline-block">
              <h1 className="text-2xl font-black uppercase tracking-[0.4em] text-zinc-950 dark:text-white hover:opacity-80 transition-opacity">
                {SITE_CONFIG.name}
              </h1>
            </Link>
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-400 dark:text-zinc-500">
              Create your account
            </p>
          </div>

          <div className="space-y-4">
            <GoogleSignInButton onError={setError} text="continue_with" />

            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-900" />
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400">
                or
              </span>
              <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-900" />
            </div>
          </div>

          <form onSubmit={handleSignUp} className="space-y-5">
            {error && (
              <div className="p-3.5 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs font-mono">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                Full Name
              </label>
              <Input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
                autoComplete="name"
                className="bg-transparent text-zinc-950 dark:text-white border-zinc-200 dark:border-zinc-800 focus-visible:ring-zinc-950 dark:focus-visible:ring-white rounded-none h-11"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                Email Address
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="bg-transparent text-zinc-950 dark:text-white border-zinc-200 dark:border-zinc-800 focus-visible:ring-zinc-950 dark:focus-visible:ring-white rounded-none h-11"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  autoComplete="new-password"
                  minLength={6}
                  className="bg-transparent text-zinc-950 dark:text-white border-zinc-200 dark:border-zinc-800 focus-visible:ring-zinc-950 dark:focus-visible:ring-white rounded-none h-11 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full h-12 rounded-none bg-black dark:bg-white text-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-black uppercase tracking-[0.25em] transition-transform active:scale-95"
            >
              {isLoading ? "Creating account..." : "Create Account"}
              {!isLoading && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </form>

          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
            Already have an account?{" "}
            <Link
              href="/signin"
              className="font-bold uppercase tracking-wider text-zinc-950 dark:text-white underline underline-offset-4 hover:opacity-70 transition-opacity"
            >
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}