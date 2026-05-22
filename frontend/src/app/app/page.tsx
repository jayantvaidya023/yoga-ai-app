'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, Upload } from 'lucide-react'
import LiveCoach from '@/components/live/LiveCoach'
import UploadCheck from '@/components/upload/UploadCheck'

const tabs = [
  { id: 'live',   label: 'Live Coach',   icon: <Camera size={16} /> },
  { id: 'upload', label: 'Upload Check', icon: <Upload size={16} /> },
] as const

type Tab = (typeof tabs)[number]['id']

export default function AppPage() {
  const [tab, setTab] = useState<Tab>('live')

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold gradient-text mb-1">Training Dashboard</h1>
        <p className="text-[var(--text-dim)] text-sm">Analyse your asana in real-time or upload media for a full report.</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-2 mb-8 p-1 rounded-xl border border-[var(--border)] w-fit">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all border ${
              tab === t.id
                ? 'tab-active border-[var(--jade)]'
                : 'border-transparent text-[var(--text-dim)] hover:text-[var(--jade)]'
            }`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div key={tab}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.25 }}>
          {tab === 'live'   && <LiveCoach />}
          {tab === 'upload' && <UploadCheck />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
