'use client'

import { motion } from 'framer-motion'
import { AlertCircle, CheckCircle, ChevronRight, Download } from 'lucide-react'
import ScoreRing from './ScoreRing'
import type { AnalysisResult } from '@/lib/types'
import { severityColor } from '@/lib/api'

interface Props {
  result: AnalysisResult
  compact?: boolean
}

export default function ResultCard({ result, compact = false }: Props) {
  const { asana, confidence, score, grade, mistakes, steps, annotated_url, debug } = result

  return (
    <motion.div
      className="glass p-6 space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}>

      {/* Header */}
      <div className="flex items-center gap-6 flex-wrap">
        <ScoreRing score={score} grade={grade} size={compact ? 90 : 120} />
        <div>
          <p className="text-xs text-[var(--text-muted)] font-mono uppercase tracking-widest mb-1">Detected Asana</p>
          <h2 className="font-display text-2xl font-bold text-[var(--text)] capitalize">{asana}</h2>
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs glass-light px-2 py-1 rounded font-mono text-[var(--jade)]">
              {(confidence * 100).toFixed(0)}% confidence
            </span>
            <span className="text-xs text-[var(--text-muted)] font-mono">
              {debug.latency_ms}ms
            </span>
          </div>
        </div>
      </div>

      {/* Mistakes */}
      {mistakes.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)] mb-3 flex items-center gap-2">
            <AlertCircle size={16} className="text-amber-400" /> Corrections Needed
          </h3>
          <div className="space-y-2">
            {mistakes.map((m, i) => (
              <motion.div key={m.key}
                className="flex items-start gap-3 glass-light p-3 rounded-lg"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.07 }}>
                <span className="w-2 h-2 rounded-full shrink-0 mt-1.5" style={{ background: severityColor(m.severity) }} />
                <span className="text-sm text-[var(--text-dim)]">{m.message}</span>
                <span className="ml-auto text-xs font-mono uppercase" style={{ color: severityColor(m.severity) }}>{m.severity}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {mistakes.length === 0 && (
        <div className="flex items-center gap-2 text-[var(--jade)] text-sm glass-light p-3 rounded-lg">
          <CheckCircle size={16} /> Perfect form! No corrections needed.
        </div>
      )}

      {/* Steps */}
      {!compact && steps.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[var(--text)] mb-3">Step-by-Step Guide</h3>
          <div className="space-y-2">
            {steps.map((s, i) => (
              <div key={s.step} className="flex gap-3 glass-light p-3 rounded-lg">
                <span className="w-6 h-6 rounded-full bg-[var(--jade-glow)] text-[var(--jade)] text-xs font-bold flex items-center justify-center shrink-0">
                  {s.step}
                </span>
                <div>
                  <p className="text-sm font-medium text-[var(--text)]">{s.title}</p>
                  <p className="text-xs text-[var(--text-dim)] mt-0.5">{s.instruction}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Download annotated output */}
      {annotated_url && (
        <div className="pt-2 border-t border-[var(--border)]">
          <div className="mb-3">
            <img src={annotated_url} alt="Annotated output" className="rounded-lg max-h-64 object-contain border border-[var(--border)]" />
          </div>
          <a href={annotated_url} download
            className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-lg border border-[var(--jade)] text-[var(--jade)] hover:bg-[var(--jade-glow)] transition-colors">
            <Download size={16} /> Download Annotated Output
          </a>
        </div>
      )}
    </motion.div>
  )
}
