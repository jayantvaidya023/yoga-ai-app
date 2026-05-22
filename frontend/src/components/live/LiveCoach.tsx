'use client'

import { useRef, useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Camera, CameraOff, Circle, StopCircle, Wifi, WifiOff, AlertCircle, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import ScoreRing from '@/components/ui/ScoreRing'
import type { AnalysisResult } from '@/lib/types'
import { severityColor } from '@/lib/api'

const WS_URL = 'ws://localhost:8000/ws/live'
const FPS_INTERVAL = 1000 / 10  // ~10 FPS

export default function LiveCoach() {
  const videoRef     = useRef<HTMLVideoElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const wsRef        = useRef<WebSocket | null>(null)
  const intervalRef  = useRef<NodeJS.Timeout | null>(null)
  const sessionRef   = useRef<AnalysisResult[]>([])

  const [streaming, setStreaming]     = useState(false)
  const [connected, setConnected]     = useState(false)
  const [recording, setRecording]     = useState(false)
  const [result, setResult]           = useState<AnalysisResult | null>(null)
  const [annotatedSrc, setAnnotated]  = useState<string | null>(null)
  const [activeStep, setActiveStep]   = useState(0)
  const [latency, setLatency]         = useState(0)
  const [sessionCount, setSessionCount] = useState(0)

  /* ── Start webcam ── */
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setStreaming(true)
      connectWS()
    } catch (e) {
      toast.error('Camera permission denied or not available')
    }
  }, [])

  /* ── Stop webcam ── */
  const stopCamera = useCallback(() => {
    if (intervalRef.current)  clearInterval(intervalRef.current)
    if (wsRef.current)        wsRef.current.close()
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream
      stream.getTracks().forEach(t => t.stop())
      videoRef.current.srcObject = null
    }
    setStreaming(false)
    setConnected(false)
    setRecording(false)
    setResult(null)
    setAnnotated(null)
    intervalRef.current = null
    wsRef.current = null
  }, [])

  /* ── WebSocket ── */
  const connectWS = useCallback(() => {
    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setConnected(true)
      startSendingFrames()
    }
    ws.onmessage = (e) => {
      try {
        const data: AnalysisResult & { annotated_frame?: string } = JSON.parse(e.data)
        if ((data as any).error) return

        setLatency(data.debug?.latency_ms ?? 0)
        setResult(data)

        if (data.annotated_frame) {
          setAnnotated(`data:image/jpeg;base64,${data.annotated_frame}`)
        }

        if (recording) {
          sessionRef.current.push(data)
          setSessionCount(sessionRef.current.length)
        }
      } catch {}
    }
    ws.onerror   = () => { toast.error('WebSocket connection failed'); setConnected(false) }
    ws.onclose   = () => { setConnected(false); if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [recording])

  const startSendingFrames = useCallback(() => {
    const canvas = canvasRef.current
    const video  = videoRef.current
    if (!canvas || !video) return

    intervalRef.current = setInterval(() => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      canvas.width  = video.videoWidth  || 640
      canvas.height = video.videoHeight || 480
      ctx.drawImage(video, 0, 0)
      const b64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1]
      wsRef.current.send(JSON.stringify({ frame: b64 }))
    }, FPS_INTERVAL)
  }, [])

  const toggleRecording = () => {
    if (recording) {
      const count = sessionRef.current.length
      const blob  = new Blob([JSON.stringify(sessionRef.current, null, 2)], { type: 'application/json' })
      const url   = URL.createObjectURL(blob)
      const a     = document.createElement('a')
      a.href = url; a.download = `yoga-session-${Date.now()}.json`; a.click()
      sessionRef.current = []
      setSessionCount(0)
      toast.success(`Session saved — ${count} frames recorded`)
    }
    setRecording(r => !r)
  }

  useEffect(() => () => stopCamera(), [])

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
      {/* ── Camera panel ── */}
      <div className="space-y-4">
        <div className="glass rounded-2xl overflow-hidden relative aspect-video bg-[var(--surface)]">
          {streaming && annotatedSrc ? (
            <img src={annotatedSrc} alt="Live annotated" className="w-full h-full object-contain" />
          ) : (
            <video ref={videoRef} className="w-full h-full object-contain" muted playsInline />
          )}
          <canvas ref={canvasRef} className="hidden" />

          {/* Overlay badges */}
          {streaming && (
            <div className="absolute top-3 left-3 flex gap-2">
              <span className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full glass font-mono ${connected ? 'text-[var(--jade)]' : 'text-red-400'}`}>
                {connected ? <Wifi size={12}/> : <WifiOff size={12}/>}
                {connected ? `${latency}ms` : 'Disconnected'}
              </span>
              {recording && (
                <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}
                  className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-full glass text-red-400 font-mono">
                  <Circle size={10} fill="red" /> REC {sessionCount}
                </motion.span>
              )}
            </div>
          )}

          {!streaming && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-[var(--text-muted)]">
              <Camera size={48} className="mb-3 opacity-30" />
              <p className="text-sm">Click Start to activate camera</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={streaming ? stopCamera : startCamera}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all ${
              streaming
                ? 'bg-red-500/20 border border-red-500/40 text-red-400 hover:bg-red-500/30'
                : 'bg-[var(--jade)] text-[var(--bg)] hover:brightness-110 glow-jade'
            }`}>
            {streaming ? <><CameraOff size={16}/> Stop</> : <><Camera size={16}/> Start Camera</>}
          </button>

          {streaming && (
            <button onClick={toggleRecording}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all border ${
                recording
                  ? 'border-red-500 text-red-400 hover:bg-red-500/10'
                  : 'border-[var(--border)] text-[var(--text-dim)] hover:border-red-400 hover:text-red-400'
              }`}>
              {recording ? <><StopCircle size={16}/> Stop & Save</> : <><Circle size={16}/> Record Session</>}
            </button>
          )}
        </div>
      </div>

      {/* ── Side panel ── */}
      <div className="space-y-4">
        {result ? (
          <AnimatePresence mode="wait">
            <motion.div key={result.asana + result.score}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4">

              {/* Asana + Score */}
              <div className="glass p-4">
                <p className="text-xs text-[var(--text-muted)] font-mono uppercase tracking-widest mb-2">Current Pose</p>
                <div className="flex items-center gap-4">
                  <ScoreRing score={result.score} grade={result.grade} size={80} strokeWidth={6} />
                  <div>
                    <p className="font-display text-lg font-bold capitalize text-[var(--text)]">{result.asana}</p>
                    <p className="text-xs text-[var(--text-dim)] mt-1">
                      {(result.confidence * 100).toFixed(0)}% confident
                    </p>
                  </div>
                </div>
              </div>

              {/* Live mistakes */}
              <div className="glass p-4">
                <p className="text-xs text-[var(--text-muted)] font-mono uppercase tracking-widest mb-3">Live Feedback</p>
                {result.mistakes.length === 0 ? (
                  <div className="flex items-center gap-2 text-[var(--jade)] text-sm">
                    <CheckCircle size={16} /> Great form!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {result.mistakes.map(m => (
                      <div key={m.key} className="flex items-start gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0 mt-1" style={{ background: severityColor(m.severity) }} />
                        <p className="text-xs text-[var(--text-dim)] leading-relaxed">{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Steps */}
              {result.steps.length > 0 && (
                <div className="glass p-4">
                  <p className="text-xs text-[var(--text-muted)] font-mono uppercase tracking-widest mb-3">Step Guide</p>
                  <div className="space-y-2">
                    {result.steps.map((s, i) => (
                      <button key={s.step} onClick={() => setActiveStep(i)}
                        className={`w-full text-left flex gap-3 p-2 rounded-lg transition-all ${
                          activeStep === i ? 'bg-[var(--jade-glow)] border border-[var(--jade)]/30' : 'hover:bg-[var(--jade-glow)]/50'
                        }`}>
                        <span className="w-5 h-5 rounded-full bg-[var(--jade-glow)] text-[var(--jade)] text-xs font-bold flex items-center justify-center shrink-0">
                          {s.step}
                        </span>
                        <div>
                          <p className="text-xs font-medium text-[var(--text)]">{s.title}</p>
                          {activeStep === i && (
                            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                              className="text-xs text-[var(--text-dim)] mt-1">{s.instruction}</motion.p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="glass p-6 flex flex-col items-center justify-center text-center h-64">
            <Camera size={32} className="text-[var(--text-muted)] mb-3" />
            <p className="text-sm text-[var(--text-muted)]">Start the camera to see live analysis</p>
          </div>
        )}
      </div>
    </div>
  )
}
