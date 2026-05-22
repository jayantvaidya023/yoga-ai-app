# 🧘 YogaAI — Real-Time Pose Intelligence System

A full-stack web application for AI-powered yoga asana detection, scoring, and coaching. Built with **Next.js 14** + **FastAPI** + **YOLOv8 Pose**.

---

## 📁 Project Structure

```
yoga-ai-app/
├── backend/                  # FastAPI Python backend
│   ├── main.py               # API routes, WebSocket
│   ├── services/
│   │   └── inference.py      # ← PLUG YOUR MODEL IN HERE
│   ├── requirements.txt
│   └── tests/
│       └── test_inference.py
├── frontend/                 # Next.js 14 frontend
│   ├── src/
│   │   ├── app/              # App Router pages
│   │   │   ├── page.tsx      # Landing page
│   │   │   └── app/          # Dashboard
│   │   │       ├── page.tsx  # Live Coach + Upload Check
│   │   │       └── history/  # Session history
│   │   ├── components/
│   │   │   ├── live/         # LiveCoach webcam component
│   │   │   ├── upload/       # UploadCheck component
│   │   │   └── ui/           # Shared UI (ScoreRing, ResultCard, Skeleton)
│   │   └── lib/
│   │       ├── api.ts        # API client functions
│   │       └── types.ts      # TypeScript types
│   └── package.json
├── .env.example
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10 or 3.11
- Node.js 18+ and npm/pnpm
- (Optional) CUDA GPU for faster inference

### 1. Clone and copy env

```bash
cp .env.example .env
```

### 2. Start Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend runs at: http://localhost:8000

### 3. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

### Windows notes
- Use PowerShell or Git Bash
- `pip install` works normally
- `uvicorn` command is the same

---

## 🔌 Connecting Your Existing YOLOv8 Code

**Only one file needs editing:** `backend/services/inference.py`

### Step 1 — Load your pipeline (TODO #1)

Find the `_load_models()` function and initialise your `YogaInferencePipeline`:

```python
# backend/services/inference.py  →  _load_models()

from src.core.pipeline import YogaInferencePipeline

global _PIPE
_PIPE = YogaInferencePipeline(
    model_path  = "models/yoga_model.pkl",
    yolo_model  = "yolov8s-pose.pt",
    configs_dir = "configs/asana_configs",
)
```

### Step 2 — Replace the stub inference (TODO #2)

Find `_run_inference()` and replace its body with your pipeline call:

```python
def _run_inference(frame_bgr):
    result = _PIPE.process_frame(frame_bgr)

    # Map your result keys → adapter schema
    mistakes = []
    for i, correction in enumerate(result.get("feedback", {}).get("corrections", [])):
        mistakes.append({
            "key":      f"correction_{i}",
            "message":  correction,
            "severity": "med",
        })

    score = int(result.get("score", 0))
    asana = result.get("pose_name") or "unknown"

    result_dict = build_result_dict(
        asana      = asana,
        confidence = score / 100.0,
        score      = score,
        grade      = result.get("grade", grade_from_score(score)),
        mistakes   = mistakes,
        keypoints  = [],   # optionally extract from YOLO result
    )

    # result["frame"] is your annotated BGR image
    return result_dict, result.get("frame")
```

### Step 3 — Copy your src/ folder

Copy your existing `src/` (with `core/pipeline.py`, `models/`, `configs/`) into the `backend/` directory so imports work:

```
backend/
├── main.py
├── services/inference.py
├── src/                    ← copy from your yoga_ai_system/
│   └── core/pipeline.py
├── models/                 ← your trained models
└── configs/                ← your asana_configs/
```

---

## 🌐 API Reference

### POST `/api/analyze/image`
Upload a yoga pose image for analysis.

```bash
curl -X POST http://localhost:8000/api/analyze/image \
  -F "file=@pose.jpg"
```

### POST `/api/analyze/video`
Upload a yoga session video.

```bash
curl -X POST http://localhost:8000/api/analyze/video \
  -F "file=@session.mp4"
```

### GET `/api/history`
Returns last 50 analysis records as JSON array.

### WS `/ws/live`
WebSocket for real-time frame analysis.
Send: `{"frame": "<base64 JPEG>"}`
Receive: Full result JSON + `"annotated_frame": "<base64 JPEG>"`

### Response JSON Schema

```json
{
  "asana":      "tadasana",
  "confidence": 0.87,
  "score":      88,
  "grade":      "A",
  "mistakes":   [
    { "key": "left_shoulder_high", "message": "Lower your left shoulder", "severity": "med" }
  ],
  "steps":      [
    { "step": 1, "title": "Stand tall", "instruction": "Feet together, spine neutral..." }
  ],
  "keypoints":  [{ "x": 0.5, "y": 0.3, "c": 0.95 }],
  "debug":      { "latency_ms": 42 },
  "annotated_url": "/outputs/abc123.jpg"
}
```

---

## 🧪 Tests

### Backend

```bash
cd backend
pip install pytest
pytest tests/ -v
```

### Frontend type check

```bash
cd frontend
npm run typecheck
```

---

## 🎨 UI Features

| Feature | Status |
|---|---|
| Landing page with animations | ✅ |
| Live webcam + WebSocket | ✅ |
| Score ring (animated) | ✅ |
| Real-time mistake list | ✅ |
| Step-by-step guide | ✅ |
| Session recording & export | ✅ |
| Image drag & drop upload | ✅ |
| Video upload + progress bar | ✅ |
| Annotated output download | ✅ |
| Session history page | ✅ |
| Skeleton loaders | ✅ |
| Toast notifications | ✅ |
| Dark mode (default) | ✅ |
| Mobile responsive | ✅ |

---

## 🛠 Future Roadmap

- [ ] Light/dark mode toggle
- [ ] S3 storage adapter (interface ready in `OUTPUT_DIR`)
- [ ] Multi-user sessions with auth
- [ ] Progress charts over time
- [ ] PDF session report export
- [ ] Mobile camera (landscape mode)

---

## 📦 Tech Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 14, TypeScript, TailwindCSS, Framer Motion |
| Backend | FastAPI, Python 3.11, OpenCV |
| AI/ML | YOLOv8 Pose, scikit-learn |
| Realtime | WebSocket (native browser API + FastAPI WebSocket) |
| Storage | Local filesystem (S3-ready interface) |
