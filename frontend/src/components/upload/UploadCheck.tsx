'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Image, Video, X, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { analyzeImage, analyzeVideo } from '@/lib/api'
import type { AnalysisResult } from '@/lib/types'
import ResultCard from '@/components/ui/ResultCard'
import { ResultSkeleton } from '@/components/ui/Skeleton'

type FileMode = 'image' | 'video' | null

const MAX_IMAGE_MB = 20
const MAX_VIDEO_MB = 200

export default function UploadCheck() {
  const [file, setFile]         = useState<File | null>(null)
  const [mode, setMode]         = useState<FileMode>(null)
  const [preview, setPreview]   = useState<string | null>(null)
  const [loading, setLoading]   = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult]     = useState<AnalysisResult | null>(null)

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]
    if (!f) return
    const isImg = f.type.startsWith('image/')
    const isVid = f.type.startsWith('video/')

    if (!isImg && !isVid) {
      toast.error('Only images (JPG/PNG) or videos (MP4/MOV) accepted')
      return
    }
    if (isImg && f.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`Image too large (max ${MAX_IMAGE_MB}MB)`)
      return
    }
    if (isVid && f.size > MAX_VIDEO_MB * 1024 * 1024) {
      toast.error(`Video too large (max ${MAX_VIDEO_MB}MB)`)
      return
    }

    setFile(f)
    setMode(isImg ? 'image' : 'video')
    setResult(null)
    setProgress(0)
    setPreview(isImg ? URL.createObjectURL(f) : null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': [], 'image/png': [], 'video/mp4': [], 'video/quicktime': [] },
    multiple: false,
  })

  const clearFile = () => {
    if (preview) URL.revokeObjectURL(preview)
    setFile(null); setMode(null); setPreview(null); setResult(null); setProgress(0)
  }

  const handleAnalyze = async () => {
    if (!file || !mode) return
    setLoading(true)
    setProgress(0)

    // Fake progress bar for UX
    const progressInterval = setInterval(() => {
      setProgress(p => {
        if (p >= 90) { clearInterval(progressInterval); return 90 }
        return p + (mode === 'video' ? 2 : 10)
      })
    }, 300)

    try {
      const res = mode === 'image' ? await analyzeImage(file) : await analyzeVideo(file)
      setProgress(100)
      setResult(res)
      toast.success(`Analysis complete — Grade: ${res.grade}`)
    } catch (e: any) {
      toast.error(e.message || 'Analysis failed')
    } finally {
      clearInterval(progressInterval)
      setProgress(100)
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">

      {/* Drop zone */}
      {!file ? (
        <div {...getRootProps()} className="focus:outline-none">
          <motion.div
            className={`glass rounded-2xl p-12 text-center cursor-pointer transition-all border-2 border-dashed ${
              isDragActive ? 'border-[var(--jade)] bg-[var(--jade-glow)]' : 'border-[var(--border)] hover:border-[var(--jade)] hover:bg-[var(--jade-glow)]/30'
            }`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}>
          <input {...getInputProps()} />
          <Upload size={40} className={`mx-auto mb-4 ${isDragActive ? 'text-[var(--jade)]' : 'text-[var(--text-muted)]'}`} />
          <p className="font-semibold text-[var(--text)] mb-2">
            {isDragActive ? 'Drop it here!' : 'Drag & drop your file'}
          </p>
          <p className="text-sm text-[var(--text-dim)]">or click to browse</p>
          <div className="flex justify-center gap-4 mt-6 text-xs text-[var(--text-muted)] font-mono">
            <span className="flex items-center gap-1"><Image size={12}/> JPG, PNG up to {MAX_IMAGE_MB}MB</span>
            <span className="flex items-center gap-1"><Video size={12}/> MP4, MOV up to {MAX_VIDEO_MB}MB</span>
          </div>
          </motion.div>
        </div>

      ) : (
        <motion.div className="glass rounded-2xl p-5 space-y-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* File info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[var(--jade-glow)] flex items-center justify-center text-[var(--jade)]">
                {mode === 'image' ? <Image size={20}/> : <Video size={20}/>}
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--text)] truncate max-w-xs">{file.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{(file.size / 1024 / 1024).toFixed(2)} MB · {mode}</p>
              </div>
            </div>
            <button onClick={clearFile} className="text-[var(--text-muted)] hover:text-red-400 transition-colors">
              <X size={18}/>
            </button>
          </div>

          {/* Image preview */}
          {preview && (
            <img src={preview} alt="Preview" className="rounded-xl max-h-64 object-contain w-full border border-[var(--border)]" />
          )}

          {/* Video preview */}
          {mode === 'video' && file && (
            <video src={URL.createObjectURL(file)} controls className="w-full rounded-xl max-h-64 border border-[var(--border)]" />
          )}

          {/* Progress */}
          {loading && (
            <div>
              <div className="flex justify-between text-xs text-[var(--text-muted)] mb-1">
                <span>Analysing {mode}...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface2)] overflow-hidden">
                <motion.div className="h-full bg-[var(--jade)] rounded-full progress-fill"
                  style={{ width: `${progress}%` }} />
              </div>
              {mode === 'video' && (
                <p className="text-xs text-[var(--text-muted)] mt-2">Video processing may take a minute...</p>
              )}
            </div>
          )}

          {/* Analyze button */}
          {!result && (
            <button onClick={handleAnalyze} disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--jade)] text-[var(--bg)] font-semibold transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed glow-jade">
              {loading ? <><Loader2 size={18} className="animate-spin"/> Analysing…</> : 'Analyse Now'}
            </button>
          )}

          {result && !loading && (
            <button onClick={clearFile}
              className="w-full py-2 rounded-xl border border-[var(--border)] text-[var(--text-dim)] text-sm hover:border-[var(--jade)] hover:text-[var(--jade)] transition-all">
              Analyse Another File
            </button>
          )}
        </motion.div>
      )}

      {/* Loading skeleton */}
      {loading && !result && (
        <div className="glass p-6">
          <ResultSkeleton />
        </div>
      )}

      {/* Result */}
      <AnimatePresence>
        {result && !loading && (
          <ResultCard result={result} />
        )}
      </AnimatePresence>
    </div>
  )
}
