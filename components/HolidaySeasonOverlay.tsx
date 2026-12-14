"use client"

import React, { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { X, Sparkles, ArrowRight, ChevronDown, Tag } from "lucide-react"

type HolidayMode = "none" | "season" | "christmas" | "newyear"

type OrnamentKind = "bauble-red" | "bauble-gold" | "bauble-green" | "santa-hat" | "candy-cane"

interface HangingOrnament {
  id: string
  positionStyle: React.CSSProperties
  stringHeight: number
  kind: OrnamentKind
  delay: string
  mobileVisible: boolean
}

const HANGING_ORNAMENTS: HangingOrnament[] = [
  {
    id: "left-edge-ball",
    positionStyle: { left: "2.5%" },
    stringHeight: 34,
    kind: "bauble-red",
    delay: "0s",
    mobileVisible: true,
  },
  {
    id: "left-inner-hat",
    positionStyle: { left: "13%" },
    stringHeight: 20,
    kind: "santa-hat",
    delay: "0.8s",
    mobileVisible: true,
  },
  {
    id: "left-mid-gold",
    positionStyle: { left: "24%" },
    stringHeight: 40,
    kind: "bauble-gold",
    delay: "1.5s",
    mobileVisible: false,
  },
  {
    id: "left-center-cane",
    positionStyle: { left: "34%" },
    stringHeight: 24,
    kind: "candy-cane",
    delay: "0.4s",
    mobileVisible: false,
  },
  {
    id: "right-center-green",
    positionStyle: { right: "34%" },
    stringHeight: 26,
    kind: "bauble-green",
    delay: "1.1s",
    mobileVisible: false,
  },
  {
    id: "right-mid-red",
    positionStyle: { right: "24%" },
    stringHeight: 38,
    kind: "bauble-red",
    delay: "1.7s",
    mobileVisible: false,
  },
  {
    id: "right-inner-gold",
    positionStyle: { right: "13%" },
    stringHeight: 22,
    kind: "bauble-gold",
    delay: "0.6s",
    mobileVisible: true,
  },
  {
    id: "right-edge-hat",
    positionStyle: { right: "2.5%" },
    stringHeight: 32,
    kind: "santa-hat",
    delay: "1.3s",
    mobileVisible: true,
  },
]

const DRIFT_ITEMS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 4.6 + 1.5) % 97}%`,
  size: i % 3 === 0 ? 22 : i % 2 === 0 ? 17 : 14,
  duration: `${11 + (i % 6) * 2.1}s`,
  delay: `-${(i * 1.3) % 12}s`,
  kind: (i % 5 === 0
    ? "ball-red"
    : i % 5 === 2
    ? "ball-gold"
    : "snowflake") as "ball-red" | "ball-gold" | "snowflake",
}))

function detectVisitorHolidayState(now: Date): {
  mode: HolidayMode
  isTwentyPercentDay: boolean
} {
  const year = now.getFullYear()
  const month = now.getMonth() // 0 = Jan, 11 = Dec
  const day = now.getDate()

  // Jan 1, 2027 specifically: New Year greeting + 20% Off Promo
  if (year === 2027 && month === 0 && day === 1) {
    return { mode: "newyear", isTwentyPercentDay: true }
  }

  // Jan 2 - Jan 3, 2027: New Year greeting only (20% promo ended)
  if (year === 2027 && month === 0 && (day === 2 || day === 3)) {
    return { mode: "newyear", isTwentyPercentDay: false }
  }

  // Dec 25, 2026 specifically: Christmas Day pop + 20% Off Promo
  if (month === 11 && day === 25) {
    return { mode: "christmas", isTwentyPercentDay: true }
  }

  // Dec 21 - Dec 24, 2026: Holiday Season Drip + 20% Off Promo Banner
  if (month === 11 && day >= 21 && day <= 24) {
    return { mode: "season", isTwentyPercentDay: true }
  }

  // Holiday Season Drip (Dec 14 - Dec 30)
  if (month === 11 && day >= 14 && day <= 30) {
    return { mode: "season", isTwentyPercentDay: false }
  }

  return { mode: "none", isTwentyPercentDay: false }
}

function FestiveChristmasTree() {
  return (
    <svg
      viewBox="0 0 110 140"
      fill="none"
      className="w-[74px] h-[94px] sm:w-[92px] sm:h-[118px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <ellipse cx="55" cy="131" rx="36" ry="5.5" fill="rgba(0,0,0,0.42)" />
      <rect x="47" y="112" width="16" height="17" rx="2" fill="#78350F" stroke="#451A03" strokeWidth="1.2" />
      <rect x="55" y="112" width="8" height="17" rx="1" fill="#451A03" opacity="0.45" />

      <polygon points="55,54 12,114 55,114" fill="#16A34A" />
      <polygon points="55,54 98,114 55,114" fill="#14532D" />
      <polygon points="55,54 12,114 98,114" stroke="#052E16" strokeWidth="1.3" fill="none" />
      <path
        d="M15 113 Q26 108 36 113 Q46 108 55 113 Q64 108 74 113 Q84 108 95 113"
        stroke="#F8FAFC"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />

      <polygon points="55,34 20,86 55,86" fill="#22C55E" />
      <polygon points="55,34 90,86 55,86" fill="#15803D" />
      <polygon points="55,34 20,86 90,86" stroke="#052E16" strokeWidth="1.3" fill="none" />
      <path
        d="M23 85 Q34 80 44 85 Q55 80 66 85 Q77 80 87 85"
        stroke="#F8FAFC"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      <polygon points="55,16 30,58 55,58" fill="#4ADE80" />
      <polygon points="55,16 80,58 55,58" fill="#16A34A" />
      <polygon points="55,16 30,58 80,58" stroke="#052E16" strokeWidth="1.3" fill="none" />
      <path
        d="M32 57 Q43 53 55 57 Q67 53 78 57"
        stroke="#F8FAFC"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />

      <path
        d="M38 46 Q55 54 72 46 M29 73 Q55 83 81 73 M21 101 Q55 112 89 101"
        stroke="#FDE047"
        strokeWidth="1.8"
        strokeDasharray="3 3"
        fill="none"
        opacity="0.9"
      />

      <circle cx="43" cy="48" r="4" fill="url(#zcGradRed)" />
      <circle cx="66" cy="51" r="3.8" fill="url(#zcGradGold)" />
      <circle cx="36" cy="76" r="4.5" fill="url(#zcGradGold)" />
      <circle cx="57" cy="72" r="4.2" fill="url(#zcGradRed)" />
      <circle cx="74" cy="78" r="4.2" fill="url(#zcGradRed)" />
      <circle cx="30" cy="103" r="4.8" fill="url(#zcGradRed)" />
      <circle cx="49" cy="100" r="4.6" fill="url(#zcGradGold)" />
      <circle cx="68" cy="104" r="4.8" fill="url(#zcGradGold)" />
      <circle cx="82" cy="102" r="4.2" fill="url(#zcGradRed)" />

      <circle cx="51" cy="36" r="2.2" fill="#FEF08A" className="zc-twinkle-1" />
      <circle cx="62" cy="42" r="2.2" fill="#FCA5A5" className="zc-twinkle-2" />
      <circle cx="46" cy="63" r="2.4" fill="#FEF08A" className="zc-twinkle-2" />
      <circle cx="65" cy="65" r="2.4" fill="#86EFAC" className="zc-twinkle-1" />
      <circle cx="40" cy="91" r="2.5" fill="#FCA5A5" className="zc-twinkle-1" />
      <circle cx="59" cy="89" r="2.5" fill="#FEF08A" className="zc-twinkle-2" />
      <circle cx="76" cy="92" r="2.3" fill="#FCA5A5" className="zc-twinkle-1" />

      <polygon
        points="55,2 58.3,10.2 67.2,10.8 60.4,16.5 62.6,25.2 55,20.3 47.4,25.2 49.6,16.5 42.8,10.8 51.7,10.2"
        fill="#FACC15"
        stroke="#92400E"
        strokeWidth="1"
        className="zc-star-pulse"
      />
      <circle cx="52.5" cy="11.5" r="2" fill="#FEF9C3" />

      <g>
        <rect x="22" y="116" width="18" height="14" rx="1.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
        <rect x="29.5" y="116" width="3" height="14" fill="#FDE047" />
        <rect x="22" y="121.5" width="18" height="3" fill="#FDE047" />
      </g>
      <g>
        <rect x="70" y="118" width="16" height="12" rx="1.5" fill="#B8936D" stroke="#713F12" strokeWidth="1" />
        <rect x="76.5" y="118" width="3" height="12" fill="#DC2626" />
        <rect x="70" y="122.5" width="16" height="3" fill="#DC2626" />
      </g>
    </svg>
  )
}

function OrnamentGraphic({ kind, isNewYear }: { kind: OrnamentKind; isNewYear: boolean }) {
  if (isNewYear) {
    if (kind === "santa-hat" || kind === "candy-cane") {
      return (
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          className="drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]"
        >
          <polygon
            points="12,1 14.9,8.2 22.6,8.7 16.7,13.6 18.6,21.2 12,17 5.4,21.2 7.3,13.6 1.4,8.7 9.1,8.2"
            fill="#FACC15"
            stroke="#92400E"
            strokeWidth="0.9"
          />
          <circle cx="10" cy="9" r="1.8" fill="#FEF9C3" />
        </svg>
      )
    }
    return (
      <svg
        width="32"
        height="38"
        viewBox="0 0 26 32"
        fill="none"
        className="drop-shadow-[0_5px_9px_rgba(0,0,0,0.42)]"
      >
        <rect x="10" y="1" width="6" height="4" rx="1" fill="#FDE68A" stroke="#78350F" strokeWidth="0.8" />
        <circle cx="13" cy="18" r="11.5" fill="url(#zcGradGold)" stroke="#713F12" strokeWidth="0.8" />
        <ellipse cx="9.2" cy="13.5" rx="3" ry="1.8" transform="rotate(-28 9.2 13.5)" fill="#FFFFFF" opacity="0.85" />
      </svg>
    )
  }

  switch (kind) {
    case "bauble-red":
      return (
        <svg width="32" height="38" viewBox="0 0 26 32" fill="none" className="drop-shadow-[0_5px_9px_rgba(0,0,0,0.42)]">
          <rect x="10" y="1" width="6" height="4" rx="1" fill="#FDE047" stroke="#78350F" strokeWidth="0.8" />
          <circle cx="13" cy="18" r="11.5" fill="url(#zcGradRed)" stroke="#7F1D1D" strokeWidth="0.8" />
          <path d="M2.2 18 Q13 22 23.8 18" stroke="#FDE047" strokeWidth="1.6" fill="none" opacity="0.9" />
          <ellipse cx="9.2" cy="13.5" rx="3" ry="1.8" transform="rotate(-28 9.2 13.5)" fill="#FFFFFF" opacity="0.85" />
        </svg>
      )

    case "bauble-gold":
      return (
        <svg width="32" height="38" viewBox="0 0 26 32" fill="none" className="drop-shadow-[0_5px_9px_rgba(0,0,0,0.42)]">
          <rect x="10" y="1" width="6" height="4" rx="1" fill="#DC2626" stroke="#7F1D1D" strokeWidth="0.8" />
          <circle cx="13" cy="18" r="11.5" fill="url(#zcGradGold)" stroke="#713F12" strokeWidth="0.8" />
          <path d="M2.2 18 Q13 22 23.8 18" stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.7" />
          <ellipse cx="9.2" cy="13.5" rx="3" ry="1.8" transform="rotate(-28 9.2 13.5)" fill="#FFFFFF" opacity="0.88" />
        </svg>
      )

    case "bauble-green":
      return (
        <svg width="32" height="38" viewBox="0 0 26 32" fill="none" className="drop-shadow-[0_5px_9px_rgba(0,0,0,0.42)]">
          <rect x="10" y="1" width="6" height="4" rx="1" fill="#FDE047" stroke="#78350F" strokeWidth="0.8" />
          <circle cx="13" cy="18" r="11.5" fill="url(#zcGradGreen)" stroke="#052E16" strokeWidth="0.8" />
          <path d="M2.2 18 Q13 22 23.8 18" stroke="#FDE047" strokeWidth="1.5" fill="none" opacity="0.85" />
          <ellipse cx="9.2" cy="13.5" rx="3" ry="1.8" transform="rotate(-28 9.2 13.5)" fill="#FFFFFF" opacity="0.82" />
        </svg>
      )

    case "santa-hat":
      return (
        <svg width="36" height="34" viewBox="0 0 32 30" fill="none" className="drop-shadow-[0_5px_8px_rgba(0,0,0,0.38)]">
          <path d="M5 21 C7 9, 16 3, 27 8 C23 13, 24 17, 25 21 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
          <path d="M15 7 C17 12, 18 16, 18 21 L25 21 C24 17, 23 13, 27 8 Z" fill="#991B1B" opacity="0.65" />
          <rect x="3" y="19.5" width="24" height="6.5" rx="3.25" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
          <circle cx="28" cy="9.5" r="3.8" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
        </svg>
      )

    case "candy-cane":
      return (
        <svg width="24" height="34" viewBox="0 0 22 32" fill="none" className="drop-shadow-[0_4px_7px_rgba(0,0,0,0.36)]">
          <path d="M14 29 V11 C14 6.5 7 6.5 7 11 V14" stroke="#FFFFFF" strokeWidth="5.5" strokeLinecap="round" />
          <path
            d="M14 29 V11 C14 6.5 7 6.5 7 11 V14"
            stroke="#DC2626"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray="3.6 3.6"
          />
          <path
            d="M14 29 V11 C14 6.5 7 6.5 7 11 V14"
            stroke="#64748B"
            strokeWidth="0.8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )
  }
}

function FestiveBurstCanvas({ variant }: { variant: "christmas" | "newyear" }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const palette =
      variant === "christmas"
        ? ["#B8936D", "#FDE68A", "#DC2626", "#16A34A", "#FFFFFF"]
        : ["#B8936D", "#FACC15", "#FEF08A", "#FFFFFF", "#E5E7EB"]

    const particles = Array.from({ length: 65 }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / 65 + (Math.random() - 0.5) * 0.3
      const speed = 3 + Math.random() * 7.5
      return {
        x: width / 2,
        y: height * 0.42,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 3 + Math.random() * 4,
        color: palette[idx % palette.length],
        rotation: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 12,
        alpha: 1,
      }
    })

    const startTime = performance.now()
    const maxDuration = 3400

    const render = (now: number) => {
      const elapsed = now - startTime
      if (elapsed > maxDuration) {
        ctx.clearRect(0, 0, width, height)
        return
      }

      ctx.clearRect(0, 0, width, height)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.16
        p.vx *= 0.985
        p.rotation += p.vRot
        p.alpha = Math.max(0, 1 - elapsed / maxDuration)

        ctx.save()
        ctx.globalAlpha = p.alpha
        ctx.translate(p.x, p.y)
        ctx.rotate((p.rotation * Math.PI) / 180)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65)
        ctx.restore()
      }

      animationId = requestAnimationFrame(render)
    }

    animationId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(animationId)
  }, [variant])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[75]"
      style={{ width: "100vw", height: "100vh" }}
    />
  )
}

export function HolidaySeasonOverlay() {
  const pathname = usePathname()
  const [mode, setMode] = useState<HolidayMode>("none")
  const [isTwentyPercentDay, setIsTwentyPercentDay] = useState(false)
  const [forcedMode, setForcedMode] = useState<HolidayMode | null>(null)
  const [showPreviewBar, setShowPreviewBar] = useState(false)
  const [showPopModal, setShowPopModal] = useState(false)
  const [widgetMinimized, setWidgetMinimized] = useState(false)
  const [promoBannerDismissed, setPromoBannerDismissed] = useState(false)
  const [visitorTimezone, setVisitorTimezone] = useState("")

  const isAdminRoute = pathname?.startsWith("/admin")

  useEffect(() => {
    if (isAdminRoute) return

    try {
      setVisitorTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "")
    } catch {
      setVisitorTimezone("")
    }

    const params = new URLSearchParams(window.location.search)
    const queryHoliday = params.get("holiday")

    if (queryHoliday === "preview") {
      setShowPreviewBar(true)
      const initial = detectVisitorHolidayState(new Date())
      setForcedMode(initial.mode === "none" ? "season" : initial.mode)
      return
    }

    if (
      queryHoliday === "season" ||
      queryHoliday === "christmas" ||
      queryHoliday === "newyear" ||
      queryHoliday === "none"
    ) {
      setShowPreviewBar(true)
      setForcedMode(queryHoliday)
      return
    }

    const detected = detectVisitorHolidayState(new Date())
    setMode(detected.mode)
    setIsTwentyPercentDay(detected.isTwentyPercentDay)
  }, [isAdminRoute])

  const effectiveMode: HolidayMode = forcedMode !== null ? forcedMode : mode
  // Show the 20% off announcement specifically on Dec 21-25 and Jan 1 (or when previewing Dec 21-25 / Jan 1)
  const showTwentyPercentOffer =
    forcedMode !== null
      ? forcedMode === "christmas" || forcedMode === "newyear"
      : isTwentyPercentDay

  useEffect(() => {
    if (isAdminRoute) return

    if (effectiveMode === "christmas" || effectiveMode === "newyear") {
      const storageKey = `zc_holiday_pop_${effectiveMode}_2026_2027`
      const alreadySeen =
        forcedMode === null &&
        typeof window !== "undefined" &&
        sessionStorage.getItem(storageKey) === "1"

      if (!alreadySeen) {
        setShowPopModal(true)
        if (forcedMode === null && typeof window !== "undefined") {
          sessionStorage.setItem(storageKey, "1")
        }

        const timer = setTimeout(() => {
          setShowPopModal(false)
        }, 6500)
        return () => clearTimeout(timer)
      }
    } else {
      setShowPopModal(false)
    }
  }, [effectiveMode, forcedMode, isAdminRoute])

  useEffect(() => {
    if (!showPopModal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPopModal(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [showPopModal])

  if (isAdminRoute) return null
  if (effectiveMode === "none" && !showPreviewBar) return null

  const isNewYear = effectiveMode === "newyear"

  return (
    <>
      <svg width="0" height="0" className="sr-only" aria-hidden="true">
        <defs>
          <radialGradient id="zcGradRed" cx="32%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="38%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
          <radialGradient id="zcGradGold" cx="32%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="42%" stopColor="#FACC15" />
            <stop offset="78%" stopColor="#B8936D" />
            <stop offset="100%" stopColor="#713F12" />
          </radialGradient>
          <radialGradient id="zcGradGreen" cx="32%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="40%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#052E16" />
          </radialGradient>
        </defs>
      </svg>

      <style jsx global>{`
        @keyframes zcFestiveDrift {
          0% {
            transform: translate3d(0, -24px, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 0.95;
          }
          100% {
            transform: translate3d(26px, 102vh, 0) rotate(200deg);
            opacity: 0;
          }
        }
        @keyframes zcOrnamentSway3D {
          0%,
          100% {
            transform: perspective(420px) rotateY(-26deg) rotateZ(-4deg);
          }
          50% {
            transform: perspective(420px) rotateY(26deg) rotateZ(4deg);
          }
        }
        @keyframes zcCrestFloat3D {
          0%,
          100% {
            transform: perspective(700px) rotateY(-10deg) rotateX(4deg) translateY(0px);
          }
          50% {
            transform: perspective(700px) rotateY(10deg) rotateX(-4deg) translateY(-6px);
          }
        }
        @keyframes zcTwinkle {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.25;
          }
        }
        .zc-twinkle-1 {
          animation: zcTwinkle 1.4s ease-in-out infinite;
        }
        .zc-twinkle-2 {
          animation: zcTwinkle 1.4s ease-in-out 0.7s infinite;
        }
        .zc-star-pulse {
          animation: zcTwinkle 2.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .zc-holiday-anim,
          .zc-twinkle-1,
          .zc-twinkle-2,
          .zc-star-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {/* 0. DEC 21-25 & JAN 1 EXCLUSIVE 20% OFF ANNOUNCEMENT BAR */}
      {showTwentyPercentOffer && !promoBannerDismissed && !showPopModal && (
        <div className="fixed top-14 md:top-16 inset-x-0 z-[58] bg-zinc-950/95 backdrop-blur-md text-white border-b border-[#B8936D]/60 px-3 py-2 shadow-lg">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <Link
              href="/shop"
              className="flex items-center justify-center gap-2 flex-1 text-center font-mono text-[10px] sm:text-xs uppercase tracking-widest text-zinc-100 hover:text-[#FACC15] transition-colors"
            >
              <Tag className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span>
                {isNewYear
                  ? "NEW YEAR 2027 SPECIAL: 20% OFF ALL PRODUCTS // AUTO-APPLIED AT CHECKOUT"
                  : "CHRISTMAS SPECIAL (DEC 21–25): 20% OFF ALL PRODUCTS // AUTO-APPLIED AT CHECKOUT"}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setPromoBannerDismissed(true)}
              aria-label="Dismiss 20% off banner"
              className="text-zinc-400 hover:text-white p-0.5 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 1. HANGING 3D BALLS & HATS */}
      {effectiveMode !== "none" && (
        <div
          className={`fixed inset-x-0 ${
            showTwentyPercentOffer && !promoBannerDismissed && !showPopModal
              ? "top-[5.6rem] md:top-[6.1rem]"
              : "top-14 md:top-16"
          } bottom-0 pointer-events-none z-[55] overflow-hidden`}
          aria-hidden="true"
        >
          <div
            className="w-full h-[2.5px] opacity-90"
            style={{
              background: isNewYear
                ? "linear-gradient(90deg, transparent, #B8936D, #FACC15, #B8936D, transparent)"
                : "linear-gradient(90deg, #16A34A, #DC2626, #FACC15, #16A34A, #DC2626)",
            }}
          />

          {HANGING_ORNAMENTS.map((item) => (
            <div
              key={item.id}
              className={`${
                item.mobileVisible ? "flex" : "hidden md:flex"
              } flex-col items-center absolute top-0 zc-holiday-anim scale-90 sm:scale-100 origin-top`}
              style={{
                ...item.positionStyle,
                animation: `zcOrnamentSway3D 5s ease-in-out ${item.delay} infinite`,
              }}
            >
              <div
                className="w-[1.5px]"
                style={{
                  height: `${item.stringHeight}px`,
                  backgroundColor: isNewYear ? "#B8936D" : "#D97706",
                  boxShadow: "0 0 3px rgba(0,0,0,0.35)",
                }}
              />
              <OrnamentGraphic kind={item.kind} isNewYear={isNewYear} />
            </div>
          ))}

          {DRIFT_ITEMS.map((item) => (
            <span
              key={item.id}
              className="absolute top-0 zc-holiday-anim"
              style={{
                left: item.left,
                animation: `zcFestiveDrift ${item.duration} linear ${item.delay} infinite`,
              }}
            >
              {isNewYear || item.kind === "ball-gold" ? (
                <svg
                  width={item.size}
                  height={item.size + 3}
                  viewBox="0 0 20 24"
                  fill="none"
                  className="drop-shadow-[0_3px_5px_rgba(0,0,0,0.4)]"
                >
                  <rect x="8" y="0.5" width="4" height="3" rx="0.6" fill="#DC2626" />
                  <circle cx="10" cy="13" r="8.5" fill="url(#zcGradGold)" stroke="#713F12" strokeWidth="0.7" />
                  <ellipse cx="7" cy="9.8" rx="2.2" ry="1.3" transform="rotate(-25 7 9.8)" fill="#FFFFFF" opacity="0.85" />
                </svg>
              ) : item.kind === "ball-red" ? (
                <svg
                  width={item.size}
                  height={item.size + 3}
                  viewBox="0 0 20 24"
                  fill="none"
                  className="drop-shadow-[0_3px_5px_rgba(0,0,0,0.4)]"
                >
                  <rect x="8" y="0.5" width="4" height="3" rx="0.6" fill="#FDE047" />
                  <circle cx="10" cy="13" r="8.5" fill="url(#zcGradRed)" stroke="#7F1D1D" strokeWidth="0.7" />
                  <ellipse cx="7" cy="9.8" rx="2.2" ry="1.3" transform="rotate(-25 7 9.8)" fill="#FFFFFF" opacity="0.85" />
                </svg>
              ) : (
                <svg
                  width={item.size}
                  height={item.size}
                  viewBox="0 0 20 20"
                  fill="none"
                  style={{ filter: "drop-shadow(0 1px 3px rgba(15, 23, 42, 0.55))" }}
                >
                  <path
                    d="M10 1.5V18.5M1 10H18.5M3.8 3.8L16.2 16.2M16.2 3.8L3.8 16.2"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 1.5V18.5M1 10H18.5M3.8 3.8L16.2 16.2M16.2 3.8L3.8 16.2"
                    stroke="#7DD3FC"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="10" r="2.2" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="0.8" />
                </svg>
              )}
            </span>
          ))}
        </div>
      )}

      {/* 2. DEDICATED 3D CHRISTMAS TREE & SEASONAL BADGE */}
      {effectiveMode !== "none" && !showPopModal && (
        <div className="fixed bottom-20 md:bottom-5 left-3 sm:left-5 z-[55] flex flex-col items-start">
          {!widgetMinimized ? (
            <div className="relative flex flex-col items-start">
              <button
                type="button"
                onClick={() => setWidgetMinimized(true)}
                aria-label="Minimize holiday tree"
                className="self-end -mb-2 mr-1 z-10 w-5 h-5 rounded-full bg-zinc-950/90 text-zinc-300 hover:text-white border border-white/20 flex items-center justify-center shadow"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {!isNewYear && (
                <div className="pl-2 -mb-2 pointer-events-none select-none">
                  <FestiveChristmasTree />
                </div>
              )}

              <div className="flex items-center gap-2 bg-zinc-950/95 backdrop-blur-md text-white border border-[#B8936D]/60 px-3 py-1.5 shadow-2xl max-w-[calc(100vw-5.5rem)]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isNewYear
                      ? "#FACC15"
                      : effectiveMode === "christmas"
                      ? "#EF4444"
                      : "#22C55E",
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (effectiveMode === "christmas" || effectiveMode === "newyear") {
                      setShowPopModal(true)
                    }
                  }}
                  className="text-left font-mono text-[9.5px] sm:text-[10px] uppercase tracking-widest text-zinc-100 hover:text-white truncate"
                >
                  {showTwentyPercentOffer
                    ? isNewYear
                      ? "2027 SPECIAL // 20% OFF ALL GEAR"
                      : "DEC 21–25 // 20% OFF ALL GEAR"
                    : isNewYear
                    ? "HAPPY NEW YEAR 2027"
                    : "SEASON'S GREETINGS // ZAPATOS"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setWidgetMinimized(false)}
              className="flex items-center gap-1.5 bg-zinc-950/90 text-white border border-[#B8936D]/50 px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider shadow-lg"
            >
              <span>{isNewYear ? "2027" : "🎄"}</span>
              <span>{showTwentyPercentOffer ? "20% Off" : "Festive"}</span>
            </button>
          )}
        </div>
      )}

      {/* 3. FULL-PAGE CELEBRATION POP WITH 20% OFF ANNOUNCEMENT (DEC 25 & JAN 1) */}
      {showPopModal && (effectiveMode === "christmas" || effectiveMode === "newyear") && (
        <>
          <FestiveBurstCanvas variant={effectiveMode} />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              effectiveMode === "christmas" ? "Merry Christmas Greeting" : "Happy New Year 2027"
            }
            className="fixed inset-0 z-[70] flex items-center justify-center bg-zinc-950/95 backdrop-blur-md p-5 text-white"
          >
            <button
              type="button"
              onClick={() => setShowPopModal(false)}
              aria-label="Close greeting"
              className="absolute top-5 right-5 p-2.5 border border-white/15 text-zinc-400 hover:text-white hover:border-white/40 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="max-w-xl w-full text-center space-y-6">
              <div
                className={`mx-auto inline-flex items-center justify-center border border-[#B8936D]/50 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black shadow-2xl zc-holiday-anim ${
                  effectiveMode === "christmas"
                    ? "px-7 py-4 sm:px-9 sm:py-5"
                    : "w-24 h-24 sm:w-28 sm:h-28"
                }`}
                style={{ animation: "zcCrestFloat3D 4s ease-in-out infinite" }}
              >
                {effectiveMode === "christmas" ? (
                  <div className="relative flex flex-col items-center">
                    <span className="text-[9px] sm:text-[10px] font-mono tracking-[0.28em] text-red-500 uppercase mb-1">
                      DEC 25
                    </span>
                    <span className="text-lg sm:text-xl font-black tracking-[0.2em] text-[#B8936D] uppercase leading-none">
                      ZAPATOS
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold tracking-[0.32em] text-zinc-200 uppercase mt-1.5">
                      SPORTSWEAR
                    </span>
                    <span className="w-12 h-[2px] bg-green-600 mt-2.5" />
                  </div>
                ) : (
                  <div className="relative flex flex-col items-center">
                    <Sparkles className="w-4 h-4 text-[#B8936D] mb-1" />
                    <span className="text-2xl sm:text-3xl font-black tracking-widest text-white">
                      2027
                    </span>
                    <span className="w-10 h-[2px] bg-[#B8936D] mt-1" />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#B8936D]">
                  {effectiveMode === "christmas"
                    ? "• SEASON'S GREETINGS FROM ZAPATOS CAVE •"
                    : `• WELCOME TO 2027${visitorTimezone ? ` // ${visitorTimezone}` : ""} •`}
                </p>

                <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight leading-none text-white">
                  {effectiveMode === "christmas" ? "MERRY CHRISTMAS." : "HAPPY NEW YEAR 2027."}
                </h2>

                {/* 20% Off Highlight Badge (Shown on Dec 25 & Jan 1) */}
                {showTwentyPercentOffer && (
                  <div className="inline-flex items-center gap-2 border border-[#FACC15]/60 bg-[#FACC15]/10 px-4 py-2 text-[#FACC15] font-mono text-xs sm:text-sm font-bold uppercase tracking-widest">
                    <Tag className="w-4 h-4 shrink-0" />
                    <span>20% OFF ALL PRODUCTS // AUTO-APPLIED AT CHECKOUT</span>
                  </div>
                )}

                <p className="text-sm sm:text-base text-zinc-300 max-w-md mx-auto leading-relaxed">
                  {effectiveMode === "christmas"
                    ? "Enjoy an automatic 20% off every product at checkout through December 25th. Wishing you strength, rest, and festive warmth from Zapatos Cave."
                    : showTwentyPercentOffer
                    ? "Kick off 2027 with an automatic 20% off every product at checkout today, January 1st. Raw Utility. Zero Excess."
                    : "New year, sharper discipline. Wishing every athlete and supporter around the world a strong, relentless 2027 — Raw Utility. Zero Excess."}
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/shop"
                  onClick={() => setShowPopModal(false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white text-black hover:bg-zinc-200 px-7 py-3.5 text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  {showTwentyPercentOffer ? "Shop 20% Off Now" : "Enter Store"}{" "}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 4. OPTIONAL PREVIEW SWITCHER BAR */}
      {showPreviewBar && (
        <div className="fixed top-28 sm:top-32 left-1/2 -translate-x-1/2 z-[80] bg-zinc-950/95 text-white border border-[#B8936D]/50 px-3 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-mono uppercase tracking-wider max-w-[95vw]">
          <span className="text-[#B8936D] font-bold mr-1">Preview:</span>
          {(
            [
              { id: "none", label: "Off" },
              { id: "season", label: "Holiday Drip" },
              { id: "christmas", label: "Dec 21–25 (20% Off)" },
              { id: "newyear", label: "Jan 1 (20% Off)" },
            ] as { id: HolidayMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setForcedMode(tab.id)
                setWidgetMinimized(false)
                setPromoBannerDismissed(false)
                if (tab.id === "christmas" || tab.id === "newyear") {
                  setShowPopModal(true)
                }
              }}
              className={`px-2.5 py-1 transition-colors ${
                effectiveMode === tab.id
                  ? "bg-[#B8936D] text-black font-bold"
                  : "bg-zinc-900 text-zinc-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowPreviewBar(false)}
            aria-label="Close preview bar"
            className="ml-1 text-zinc-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  )
}