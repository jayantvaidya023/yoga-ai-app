export interface Mistake {
  key: string
  message: string
  severity: 'low' | 'med' | 'high'
}

export interface Step {
  step: number
  title: string
  instruction: string
}

export interface Keypoint {
  x: number
  y: number
  c: number
}

export interface AnalysisResult {
  asana: string
  confidence: number
  score: number
  grade: string
  mistakes: Mistake[]
  steps: Step[]
  keypoints: Keypoint[]
  debug: { latency_ms: number }
  annotated_url?: string | null
}

export interface HistoryRecord extends AnalysisResult {
  id: string
  timestamp: number
  mode: 'image' | 'video'
}
