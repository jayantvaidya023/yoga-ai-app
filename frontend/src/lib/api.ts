import type { AnalysisResult, HistoryRecord } from './types'

const BASE = '/api'

export async function analyzeImage(file: File): Promise<AnalysisResult> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch(`${BASE}/analyze/image`, { method: 'POST', body: fd })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Image analysis failed')
  }
  return res.json()
}

export async function analyzeVideo(file: File): Promise<AnalysisResult> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch(`${BASE}/analyze/video`, { method: 'POST', body: fd })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Video analysis failed')
  }
  return res.json()
}

export async function getHistory(): Promise<HistoryRecord[]> {
  const res = await fetch(`${BASE}/history`)
  if (!res.ok) return []
  return res.json()
}

export async function deleteHistory(id: string): Promise<void> {
  await fetch(`${BASE}/history/${id}`, { method: 'DELETE' })
}

export function gradeColor(grade: string): string {
  const map: Record<string, string> = {
    'A+': '#15b974', 'A': '#22c55e', 'B': '#84cc16',
    'C':  '#eab308', 'D': '#f97316', 'F': '#ef4444',
  }
  return map[grade] ?? '#6b7280'
}

export function severityColor(s: string): string {
  return s === 'high' ? '#ef4444' : s === 'med' ? '#f97316' : '#eab308'
}

export function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toLocaleString()
}
