import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const oauthError = searchParams.get("error")
  const oauthErrorDesc = searchParams.get("error_description")
  const nextParam = searchParams.get("next") ?? "/account"
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/account"

  if (oauthError) {
    console.error("[auth/callback] OAuth error:", oauthError, oauthErrorDesc)
    return NextResponse.redirect(`${origin}/signin?error=oauth_rejected`)
  }

  if (!code) {
    console.error("[auth/callback] Missing code param. Full URL:", request.url)
    return NextResponse.redirect(`${origin}/signin?error=missing_code`)
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error("[auth/callback] exchangeCodeForSession failed:", error.message)
      return NextResponse.redirect(`${origin}/signin?error=exchange_failed`)
    }

    const forwardedHost = request.headers.get("x-forwarded-host")
    const isLocalEnv = process.env.NODE_ENV === "development"

    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${next}`)
    } else if (forwardedHost) {
      return NextResponse.redirect(`https://${forwardedHost}${next}`)
    } else {
      return NextResponse.redirect(`${origin}${next}`)
    }
  } catch (err) {
    console.error("[auth/callback] Unexpected error:", err)
    return NextResponse.redirect(`${origin}/signin?error=callback_exception`)
  }
}