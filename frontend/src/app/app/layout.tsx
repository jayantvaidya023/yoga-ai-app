'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Activity, History, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const nav = [
  { href: '/app',         icon: <Activity size={18} />, label: 'Dashboard' },
  { href: '/app/history', icon: <History  size={18} />, label: 'History'   },
  { href: '/',            icon: <Home     size={18} />, label: 'Home'      },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex min-h-screen">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-56 glass border-r border-[var(--border)] p-4 fixed inset-y-0 z-40">
        <Link href="/" className="font-display text-xl font-bold gradient-text mb-8 block">YogaAI</Link>
        <nav className="flex flex-col gap-1 flex-1">
          {nav.map(n => (
            <Link key={n.href} href={n.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                path === n.href ? 'tab-active' : 'text-[var(--text-dim)] hover:text-[var(--jade)] hover:bg-[var(--jade-glow)]'
              }`}>
              {n.icon}{n.label}
            </Link>
          ))}
        </nav>
        <div className="text-xs text-[var(--text-muted)] mt-4">v1.0.0 — Local Mode</div>
      </aside>

      {/* Mobile header */}
      <div className="md:hidden fixed top-0 inset-x-0 z-50 flex items-center justify-between px-4 py-3 glass border-b border-[var(--border)]">
        <span className="font-display font-bold gradient-text">YogaAI</span>
        <button onClick={() => setOpen(o => !o)} className="text-[var(--text-dim)]">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="md:hidden fixed inset-0 z-40 glass flex flex-col pt-16 px-4"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {nav.map(n => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-4 text-[var(--text)] border-b border-[var(--border)]">
                {n.icon}{n.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 md:ml-56 pt-16 md:pt-0 p-4 md:p-8">
        {children}
      </main>
    </div>
  )
}
