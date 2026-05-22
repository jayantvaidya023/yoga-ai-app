"""
Yoga AI System — FastAPI Backend
Run: uvicorn main:app --reload --port 8000
"""

import os
import json
import time
import uuid
import base64
import asyncio
import logging
from pathlib import Path
from typing import Optional, List

import cv2
import numpy as np
from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from pydantic import BaseModel

from services.inference import analyze_frame, analyze_video

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Yoga AI System", version="1.0.0")

# CORS - read from env var (comma-separated list) or fall back to localhost
_raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
CORS_ORIGINS: List[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories
UPLOAD_DIR = Path("uploads")
OUTPUT_DIR = Path("outputs")
HISTORY_DIR = Path("history")
for d in [UPLOAD_DIR, OUTPUT_DIR, HISTORY_DIR]:
    d.mkdir(exist_ok=True)

# Serve static output files
app.mount("/outputs", StaticFiles(directory=str(OUTPUT_DIR)), name="outputs")

MAX_VIDEO_SIZE_MB = 200
MAX_IMAGE_SIZE_MB = 20


# ─────────────────────────── Health ───────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


# ─────────────────────────── Image endpoint ───────────────────────────

@app.post("/api/analyze/image")
async def analyze_image(file: UploadFile = File(...)):
    if file.content_type not in ["image/jpeg", "image/png", "image/jpg"]:
        raise HTTPException(400, "Only JPG/PNG images accepted")

    contents = await file.read()
    if len(contents) > MAX_IMAGE_SIZE_MB * 1024 * 1024:
        raise HTTPException(413, f"Image too large (max {MAX_IMAGE_SIZE_MB}MB)")

    # Decode image
    arr = np.frombuffer(contents, np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(400, "Could not decode image")

    # Resize if needed
    h, w = frame.shape[:2]
    if max(h, w) > 1920:
        scale = 1920 / max(h, w)
        frame = cv2.resize(frame, (int(w * scale), int(h * scale)))

    t0 = time.time()
    result, annotated = analyze_frame(frame)
    result["debug"]["latency_ms"] = round((time.time() - t0) * 1000, 1)

    # Save annotated image
    annotated_url = None
    if annotated is not None:
        out_name = f"{uuid.uuid4().hex}.jpg"
        out_path = OUTPUT_DIR / out_name
        cv2.imwrite(str(out_path), annotated)
        annotated_url = f"/outputs/{out_name}"

    # Save to history
    save_history(result, "image", annotated_url)

    return {**result, "annotated_url": annotated_url}


# ─────────────────────────── Video endpoint ───────────────────────────

@app.post("/api/analyze/video")
async def analyze_video_endpoint(file: UploadFile = File(...)):
    if file.content_type not in ["video/mp4", "video/quicktime", "video/avi", "video/x-msvideo"]:
        raise HTTPException(400, "Only MP4/MOV/AVI videos accepted")

    contents = await file.read()
    if len(contents) > MAX_VIDEO_SIZE_MB * 1024 * 1024:
        raise HTTPException(413, f"Video too large (max {MAX_VIDEO_SIZE_MB}MB)")

    # Save to disk
    ext = Path(file.filename).suffix or ".mp4"
    tmp_name = f"{uuid.uuid4().hex}{ext}"
    tmp_path = UPLOAD_DIR / tmp_name
    tmp_path.write_bytes(contents)

    t0 = time.time()
    try:
        result, annotated_path = analyze_video(str(tmp_path))
    except Exception as e:
        logger.error(f"Video analysis error: {e}")
        raise HTTPException(500, f"Analysis failed: {str(e)}")
    finally:
        tmp_path.unlink(missing_ok=True)

    result["debug"]["latency_ms"] = round((time.time() - t0) * 1000, 1)

    annotated_url = None
    if annotated_path and Path(annotated_path).exists():
        out_name = Path(annotated_path).name
        annotated_url = f"/outputs/{out_name}"

    save_history(result, "video", annotated_url)

    return {**result, "annotated_url": annotated_url}


# ─────────────────────────── WebSocket live ───────────────────────────

@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket):
    await ws.accept()
    logger.info("WebSocket connected")
    try:
        while True:
            data = await ws.receive_text()

            # Expect JSON: {"frame": "<base64 jpeg>"}
            try:
                payload = json.loads(data)
                b64 = payload.get("frame", "")
                img_bytes = base64.b64decode(b64)
                arr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            except Exception:
                await ws.send_json({"error": "invalid frame"})
                continue

            if frame is None:
                await ws.send_json({"error": "could not decode frame"})
                continue

            t0 = time.time()
            result, annotated = analyze_frame(frame)
            result["debug"]["latency_ms"] = round((time.time() - t0) * 1000, 1)

            # Encode annotated frame as base64 jpeg to send back
            if annotated is not None:
                _, buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 75])
                result["annotated_frame"] = base64.b64encode(buf).decode("utf-8")

            await ws.send_json(result)

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")


# ─────────────────────────── History ───────────────────────────

@app.get("/api/history")
def get_history():
    records = []
    for f in sorted(HISTORY_DIR.glob("*.json"), reverse=True)[:50]:
        try:
            records.append(json.loads(f.read_text()))
        except Exception:
            pass
    return records


@app.delete("/api/history/{record_id}")
def delete_history(record_id: str):
    f = HISTORY_DIR / f"{record_id}.json"
    if f.exists():
        f.unlink()
        return {"deleted": True}
    raise HTTPException(404, "Record not found")


# ─────────────────────────── Helpers ───────────────────────────

def save_history(result: dict, mode: str, annotated_url: Optional[str]):
    record_id = uuid.uuid4().hex
    record = {
        "id": record_id,
        "timestamp": time.time(),
        "mode": mode,
        "annotated_url": annotated_url,
        **result,
    }
    (HISTORY_DIR / f"{record_id}.json").write_text(json.dumps(record))
