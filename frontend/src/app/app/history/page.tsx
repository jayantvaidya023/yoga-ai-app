'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Trash2, History, Image, Video } from 'lucide-react'
import toast from 'react-hot-toast'
import { getHistory, deleteHistory, formatTimestamp, gradeColor } from '@/lib/api'
import type { HistoryRecord } from '@/lib/types'
import ResultCard from '@/components/ui/ResultCard'
import { Skeleton } from '@/components/ui/Skeleton'

export default function HistoryPage() {
  const [records, setRecords]   = useState<HistoryRecord[]>([])
  const [loading, setLoading]   = useState(true)
  const [selected, setSelected] = useState<HistoryRecord | null>(null)

  const load = async () => {
    setLoading(true)
    const data = await getHistory()
    setRecords(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await deleteHistory(id)
    setRecords(r => r.filter(x => x.id !== id))
    if (selected?.id === id) setSelected(null)
    toast.success('Record deleted')
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold gradient-text mb-1">Session History</h1>
        <p className="text-[var(--text-dim)] text-sm">Your last 50 analysis sessions, stored locally.</p>
      </div>

      {loading && (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      )}

      {!loading && records.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <History size={40} className="text-[var(--text-muted)] mx-auto mb-3" />
          <p className="text-[var(--text-dim)]">No sessions yet. Analyse a pose to see results here.</p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
        {/* List */}
        <div className="space-y-3">
          {records.map((r, i) => (
            <motion.div key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => setSelected(r)}
              className={`glass p-4 cursor-pointer transition-all hover:glow-jade flex items-center gap-4 ${
                selected?.id === r.id ? 'border-[var(--jade)] glow-jade' : ''
              }`}>
              <div className="w-10 h-10 rounded-lg bg-[var(--jade-glow)] flex items-center justify-center text-[var(--jade)] shrink-0">
                {r.mode === 'image' ? <Image size={18}/> : <Video size={18}/>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="font-semibold capitalize text-[var(--text)] truncate">{r.asana}</p>
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded font-mono"
                    style={{ color: gradeColor(r.grade), background: `${gradeColor(r.grade)}20` }}>
                    {r.grade}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{formatTimestamp(r.timestamp)}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono font-bold text-[var(--jade)]">{r.score}</p>
                <p className="text-xs text-[var(--text-muted)]">/ 100</p>
              </div>
              <button onClick={(e) => handleDelete(r.id, e)}
                className="text-[var(--text-muted)] hover:text-red-400 transition-colors ml-2 p-1 shrink-0">
                <Trash2 size={16}/>
              </button>
            </motion.div>
          ))}
        </div>

        {/* Detail */}
        {selected && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <ResultCard result={selected} />
          </motion.div>
        )}
      </div>
    </div>
  )
}
