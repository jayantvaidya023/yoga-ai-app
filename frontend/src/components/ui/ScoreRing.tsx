'use client'

import { motion } from 'framer-motion'
import { gradeColor } from '@/lib/api'

interface Props {
  score: number
  grade: string
  size?: number
  strokeWidth?: number
}

export default function ScoreRing({ score, grade, size = 120, strokeWidth = 8 }: Props) {
  const r = (size - strokeWidth * 2) / 2
  const c = 2 * Math.PI * r
  const dash = (score / 100) * c
  const color = gradeColor(grade)

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="-rotate-90 score-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke="rgba(21,185,116,0.12)" strokeWidth={strokeWidth} />
        <motion.circle cx={size/2} cy={size/2} r={r} fill="none"
          stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 1.2, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="font-mono font-bold leading-none"
          style={{ color, fontSize: size * 0.22 }}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}>
          {score}
        </motion.span>
        <span className="text-[var(--text-muted)]" style={{ fontSize: size * 0.1 }}>/ 100</span>
        <motion.span
          className="font-bold font-display mt-1"
          style={{ color, fontSize: size * 0.18 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}>
          {grade}
        </motion.span>
      </div>
    </div>
  )
}
