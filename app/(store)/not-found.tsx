"use client"

import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Home, Search } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

export default function NotFound() {
  const [mounted, setMounted] = useState(false)
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

  useEffect(() => {
    setMounted(true)

    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      })
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  // Floating particles animation
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    duration: Math.random() * 10 + 15,
    delay: Math.random() * 5,
  }))

  return (
    <div className="relative min-h-[calc(100vh-80px)] flex items-center justify-center overflow-hidden bg-gradient-to-br from-zapatos-cream via-zapatos-taupe/10 to-zapatos-cream">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-[0.04]">
        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            backgroundImage: `radial-gradient(circle at center, #0a0a0a 1px, transparent 1px)`,
            backgroundSize: "50px 50px",
            transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
          }}
        />
      </div>

      {/* Subtle Z Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none select-none absolute font-serif text-[26rem] md:text-[36rem] font-black leading-none text-neutral-950/[0.025]"
      >
        Z
      </span>

      {/* Floating Particles */}
      {mounted && (
        <div className="absolute inset-0 pointer-events-none">
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              className="absolute rounded-full bg-red-900/15"
              style={{
                left: `${particle.x}%`,
                top: `${particle.y}%`,
                width: particle.size,
                height: particle.size,
              }}
              animate={{
                y: [0, -100, 0],
                opacity: [0, 0.5, 0],
              }}
              transition={{
                duration: particle.duration,
                repeat: Infinity,
                delay: particle.delay,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      )}

      {/* Corner Frame Accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-32 h-32 border-t-2 border-l-2 border-red-900/20" />
        <div className="absolute bottom-0 right-0 w-32 h-32 border-b-2 border-r-2 border-red-900/20" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center max-w-4xl mx-auto"
        >
          {/* 404 Number with Crimson-to-Black Gradient */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="mb-4"
          >
            <motion.h1
              className="text-[10rem] md:text-[14rem] lg:text-[18rem] font-serif font-light leading-none"
              style={{
                background:
                  "linear-gradient(135deg, #0a0a0a 0%, #7f1d1d 50%, #0a0a0a 100%)",
                backgroundSize: "200% 200%",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
              animate={{
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "linear",
              }}
            >
              404
            </motion.h1>
          </motion.div>

          {/* Decorative Line */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="h-[1px] w-48 mx-auto mb-6 bg-gradient-to-r from-transparent via-red-900 to-transparent"
          />

          {/* Brand Slogan */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="text-xs font-semibold uppercase tracking-[0.4em] text-red-900 mb-6"
          >
            There Is No Finish Line
          </motion.p>

          {/* Title */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="text-4xl md:text-5xl lg:text-6xl font-serif font-light mb-6 text-zapatos-obsidian uppercase tracking-wide"
          >
            Off the <span className="italic text-red-900">Track</span>
          </motion.h2>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="text-base md:text-lg text-zapatos-charcoal/70 max-w-xl mx-auto mb-12 editorial-spacing"
          >
            The page or drop you&apos;re looking for has moved, sold out, or
            never existed. Head back to the lineup and keep moving.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.1 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Button
              size="lg"
              className="group text-sm uppercase tracking-[0.18em] px-10 py-6 bg-zapatos-obsidian text-zapatos-cream hover:bg-red-950 transition-all duration-300"
              asChild
            >
              <Link href="/">
                <Home className="mr-2 h-4 w-4" />
                Return Home
                <motion.span
                  className="ml-2"
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  →
                </motion.span>
              </Link>
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="group text-sm uppercase tracking-[0.18em] px-10 py-6 border-2 border-neutral-950 text-zapatos-obsidian hover:bg-neutral-950 hover:text-white transition-all duration-300"
              asChild
            >
              <Link href="/shop">
                <Search className="mr-2 h-4 w-4" />
                Shop All Gear
              </Link>
            </Button>
          </motion.div>

          {/* Alternative Links */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.3 }}
            className="mt-16"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-zapatos-charcoal/50 mb-5">
              Or Explore
            </p>
            <div className="flex flex-wrap justify-center gap-6">
              {[
                { name: "T-Shirts", href: "/t-shirts" },
                { name: "Shorts", href: "/shorts" },
                { name: "Tracksuits", href: "/tracksuits" },
                { name: "Wholesale", href: "/wholesale" },
                { name: "Blueprint", href: "/blueprint" },
              ].map((link, index) => (
                <motion.div
                  key={link.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 1.3 + index * 0.08 }}
                >
                  <Link
                    href={link.href}
                    className="text-sm text-zapatos-charcoal/70 hover:text-red-900 transition-colors duration-300 border-b border-transparent hover:border-red-900 pb-1"
                  >
                    {link.name}
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Subtle Crimson Gradient Orbs */}
      <motion.div
        className="absolute top-20 right-20 w-96 h-96 rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #7f1d1d 0%, transparent 70%)",
        }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.08, 0.14, 0.08],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      <motion.div
        className="absolute bottom-20 left-20 w-96 h-96 rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #171717 0%, transparent 70%)",
        }}
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.08, 0.14, 0.08],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  )
}