"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

const GSI_SCRIPT_ID = "google-gsi-client"
const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client"

type GoogleCredentialResponse = {
  credential?: string
}

type GoogleAccountsId = {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    nonce: string
    ux_mode?: "popup" | "redirect"
    context?: "signin" | "signup" | "use"
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black"
      size?: "large" | "medium" | "small"
      shape?: "rectangular" | "pill" | "circle" | "square"
      text?: "signin_with" | "signup_with" | "continue_with" | "signin"
      logo_alignment?: "left" | "center"
      width?: number
    }
  ) => void
}

function getGoogleAccountsId(): GoogleAccountsId | undefined {
  return (window as unknown as { google?: { accounts?: { id?: GoogleAccountsId } } })
    .google?.accounts?.id
}

function loadGoogleScript(): Promise<void> {
  if (getGoogleAccountsId()) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null
    if (existing) {
      if (getGoogleAccountsId()) {
        resolve()
        return
      }
      const cleanup = () => {
        existing.removeEventListener("load", onLoad)
        existing.removeEventListener("error", onError)
      }
      const onLoad = () => {
        cleanup()
        resolve()
      }
      const onError = () => {
        cleanup()
        reject(new Error("Failed to load Google Sign-In script."))
      }
      existing.addEventListener("load", onLoad)
      existing.addEventListener("error", onError)
      return
    }

    const script = document.createElement("script")
    script.id = GSI_SCRIPT_ID
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error("Failed to load Google Sign-In script."))
    }
    document.head.appendChild(script)
  })
}

async function generateNonce(): Promise<[rawNonce: string, hashedNonce: string]> {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32))
  const rawNonce = btoa(String.fromCharCode(...Array.from(randomBytes)))
  const encodedNonce = new TextEncoder().encode(rawNonce)
  const hashBuffer = await crypto.subtle.digest("SHA-256", encodedNonce)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
  return [rawNonce, hashedNonce]
}

interface GoogleSignInButtonProps {
  onError: (message: string | null) => void
  text?: "continue_with" | "signin_with" | "signup_with"
  redirectTo?: string
}

export function GoogleSignInButton({
  onError,
  text = "continue_with",
  redirectTo = "/account",
}: GoogleSignInButtonProps) {
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const onErrorRef = useRef(onError)
  const redirectToRef = useRef(redirectTo)

  onErrorRef.current = onError
  redirectToRef.current = redirectTo

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

  const [isDark, setIsDark] = useState(false)
  const [buttonWidth, setButtonWidth] = useState(400)
  const [initVersion, setInitVersion] = useState(0)
  const [retryTick, setRetryTick] = useState(0)
  const [isSigningIn, setIsSigningIn] = useState(false)

  // Keep button theme synced with Tailwind's .dark class on <html>
  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"))
    }
    syncTheme()

    const observer = new MutationObserver(syncTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })
    return () => observer.disconnect()
  }, [])

  // Keep button width responsive within Google's allowed 200px–400px range
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const updateWidth = () => {
      const clamped = Math.min(Math.max(Math.floor(el.offsetWidth), 200), 400)
      setButtonWidth((prev) => (Math.abs(prev - clamped) >= 4 ? clamped : prev))
    }

    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Load GIS script, generate SHA-256 nonce pair, and initialize Google Sign-In
  useEffect(() => {
    if (!clientId) return

    let cancelled = false

    const init = async () => {
      try {
        await loadGoogleScript()
        const [rawNonce, hashedNonce] = await generateNonce()
        if (cancelled) return

        const gis = getGoogleAccountsId()
        if (!gis) {
          throw new Error("Google Sign-In failed to initialize.")
        }

        gis.initialize({
          client_id: clientId,
          nonce: hashedNonce,
          ux_mode: "popup",
          context: text === "signup_with" ? "signup" : "signin",
          callback: async (response) => {
            if (!response.credential) {
              onErrorRef.current("Google did not return a sign-in token. Please try again.")
              return
            }

            onErrorRef.current(null)
            setIsSigningIn(true)

            try {
              const supabase = createClient()
              const { error } = await supabase.auth.signInWithIdToken({
                provider: "google",
                token: response.credential,
                nonce: rawNonce,
              })

              if (error) {
                onErrorRef.current(error.message)
                setIsSigningIn(false)
                setRetryTick((t) => t + 1)
                return
              }

              router.push(redirectToRef.current)
              router.refresh()
            } catch {
              onErrorRef.current("Failed to sign in with Google. Please try again.")
              setIsSigningIn(false)
              setRetryTick((t) => t + 1)
            }
          },
        })

        setInitVersion((v) => v + 1)
      } catch {
        if (!cancelled) {
          onErrorRef.current(
            "Google Sign-In could not load. Please use email sign-in or open this page in Chrome/Safari."
          )
        }
      }
    }

    init()
    return () => {
      cancelled = true
    }
  }, [clientId, retryTick, router, text])

  // Render Google's button whenever initialized, resized, or theme changes
  useEffect(() => {
    if (initVersion === 0 || !containerRef.current) return
    const gis = getGoogleAccountsId()
    if (!gis) return

    const container = containerRef.current
    container.innerHTML = ""
    gis.renderButton(container, {
      theme: isDark ? "filled_black" : "outline",
      size: "large",
      shape: "rectangular",
      text,
      logo_alignment: "center",
      width: buttonWidth,
    })
  }, [initVersion, isDark, buttonWidth, text])

  if (!clientId) {
    return (
      <div className="w-full h-11 flex items-center justify-center border border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
        Google Sign-In not configured
      </div>
    )
  }

  return (
    <div ref={wrapperRef} className="relative w-full min-h-[44px] flex items-center justify-center">
      <div
        ref={containerRef}
        style={{ colorScheme: isDark ? "dark" : "light" }}
        className={`flex justify-center transition-opacity ${
          isSigningIn ? "opacity-50 pointer-events-none" : "opacity-100"
        }`}
      />
      {isSigningIn && (
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-950 dark:text-white bg-white/80 dark:bg-[#08080A]/80">
          Signing in...
        </span>
      )}
    </div>
  )
}