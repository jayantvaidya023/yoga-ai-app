"""
backend/services/inference.py
═══════════════════════════════════════════════════════════════════════
ADAPTER FILE — Connect your existing YOLOv8 + Scoring code HERE.

Two public functions are used by main.py:
  • analyze_frame(image_bgr)         → (result_dict, annotated_bgr | None)
  • analyze_video(video_path: str)   → (result_dict, annotated_video_path | None)

Both must return a result_dict matching the schema below.

RESULT DICT SCHEMA
──────────────────
{
  "asana":      str,          # detected pose name e.g. "tadasana"
  "confidence": float,        # 0.0–1.0
  "score":      int,          # 0–100
  "grade":      str,          # "A+"|"A"|"B"|"C"|"D"|"F"
  "mistakes":   list[dict],   # [{key, message, severity}]
  "steps":      list[dict],   # [{step, title, instruction}]
  "keypoints":  list[dict],   # [{x, y, c}]  (normalised 0-1)
  "debug":      dict,         # {"latency_ms": 0}  – filled by caller
}
═══════════════════════════════════════════════════════════════════════
"""

import os
import time
import uuid
import logging
from pathlib import Path
from typing import Optional, Tuple

import cv2
import numpy as np

logger = logging.getLogger(__name__)

OUTPUT_DIR = Path("outputs")
OUTPUT_DIR.mkdir(exist_ok=True)

# ══════════════════════════════════════════════════════════════════════
#  TODO #1 — LOAD YOUR MODELS HERE (runs once at import time)
# ══════════════════════════════════════════════════════════════════════
# Example (replace with your real paths):
#
#   from ultralytics import YOLO
#   import pickle
#
#   _YOLO_MODEL  = YOLO("models/yolov8s-pose.pt")
#   _YOGA_MODEL  = pickle.load(open("models/yoga_model.pkl", "rb"))
#
# For now we use a stub that returns dummy data so the UI works:

_MODELS_LOADED = False

def _load_models():
    global _MODELS_LOADED
    if _MODELS_LOADED:
        return
    # TODO #1 — initialise your YogaInferencePipeline here
    # Example:
    #   global _PIPE
    #   from src.core.pipeline import YogaInferencePipeline
    #   _PIPE = YogaInferencePipeline(
    #       model_path  = "models/yoga_model.pkl",
    #       yolo_model  = "yolov8s-pose.pt",
    #       configs_dir = "configs/asana_configs",
    #   )
    _MODELS_LOADED = True
    logger.info("Models loaded (stub mode — replace with real model in TODO #1)")

_load_models()


# ══════════════════════════════════════════════════════════════════════
#  TODO #2 — REPLACE _run_inference() WITH YOUR PIPELINE CALL
# ══════════════════════════════════════════════════════════════════════
def _run_inference(frame_bgr: np.ndarray) -> Tuple[dict, Optional[np.ndarray]]:
    """
    Replace everything inside this function with your real pipeline call.

    Your existing code (from run_image.py) does:
        result = pipe.process_frame(frame)
        # result keys: status, pose_name, score, grade, decision, feedback, frame

    Map those to the schema returned here:
    ────────────────────────────────────────────────────────────────────
    FROM YOUR CODE:
        result["pose_name"]         → asana
        result["score"]             → score (already 0–100)
        result["grade"]             → grade
        result["feedback"]["corrections"] → mistakes[].message
        result["frame"]             → annotated_bgr

    Example replacement (uncomment and adjust):

        result = _PIPE.process_frame(frame_bgr)

        mistakes = []
        corrections = result.get("feedback", {}).get("corrections", [])
        for i, correction in enumerate(corrections):
            mistakes.append({
                "key": f"correction_{i}",
                "message": correction,
                "severity": "med",
            })

        asana = result.get("pose_name") or "unknown"
        score = int(result.get("score", 0))

        result_dict = build_result_dict(
            asana       = asana,
            confidence  = score / 100.0,
            score       = score,
            grade       = result.get("grade", grade_from_score(score)),
            mistakes    = mistakes,
            keypoints   = [],    # extract from YOLO if needed
        )
        return result_dict, result.get("frame")
    ────────────────────────────────────────────────────────────────────
    """

    # ── STUB LOGIC (delete once you paste your real code above) ──────
    import math, random
    h, w = frame_bgr.shape[:2]

    # Draw a fake skeleton on the frame
    annotated = frame_bgr.copy()
    cx, cy = w // 2, h // 2
    color = (0, 255, 128)
    for angle in range(0, 360, 45):
        rad = math.radians(angle)
        x2 = int(cx + 80 * math.cos(rad))
        y2 = int(cy + 80 * math.sin(rad))
        cv2.line(annotated, (cx, cy), (x2, y2), color, 2)
    cv2.circle(annotated, (cx, cy - 90), 20, (0, 200, 255), -1)  # head
    cv2.putText(annotated, "[STUB] tadasana", (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)

    score = random.randint(55, 95)
    result_dict = build_result_dict(
        asana      = "tadasana",
        confidence = 0.82,
        score      = score,
        grade      = grade_from_score(score),
        mistakes   = [
            {"key": "left_shoulder_high", "message": "Lower your left shoulder", "severity": "med"},
            {"key": "feet_wide",          "message": "Bring feet together",       "severity": "low"},
        ],
        keypoints  = [{"x": 0.5, "y": 0.1, "c": 0.95}],
    )
    return result_dict, annotated
    # ── END STUB ────────────────────────────────────────────────────


# ══════════════════════════════════════════════════════════════════════
#  PUBLIC API — called by main.py (do not rename)
# ══════════════════════════════════════════════════════════════════════

def analyze_frame(image_bgr: np.ndarray) -> Tuple[dict, Optional[np.ndarray]]:
    """Analyse a single BGR frame. Returns (result_dict, annotated_bgr)."""
    return _run_inference(image_bgr)


def analyze_video(video_path: str) -> Tuple[dict, Optional[str]]:
    """
    Analyse a video file.
    Returns (aggregated_result_dict, path_to_annotated_video | None).

    TODO #3 — Replace with your actual video pipeline if you have one.
    Current implementation: runs frame-by-frame and aggregates results.
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {video_path}")

    fps    = cap.get(cv2.CAP_PROP_FPS) or 25
    width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

    out_name = f"{uuid.uuid4().hex}.mp4"
    out_path = OUTPUT_DIR / out_name
    fourcc   = cv2.VideoWriter_fourcc(*"mp4v")
    writer   = cv2.VideoWriter(str(out_path), fourcc, fps, (width, height))

    frame_results = []
    frame_idx     = 0
    sample_every  = max(1, int(fps // 8))  # sample ~8 FPS for inference

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % sample_every == 0:
            result, annotated = _run_inference(frame)
            frame_results.append(result)
            write_frame = annotated if annotated is not None else frame
        else:
            write_frame = frame

        writer.write(write_frame)
        frame_idx += 1

    cap.release()
    writer.release()

    # Aggregate across frames
    if not frame_results:
        return _empty_result(), None

    avg_score = int(sum(r["score"] for r in frame_results) / len(frame_results))
    avg_conf  = sum(r["confidence"] for r in frame_results) / len(frame_results)

    # Most common asana
    from collections import Counter
    asana_counts = Counter(r["asana"] for r in frame_results)
    top_asana = asana_counts.most_common(1)[0][0]

    # Collect unique mistakes
    seen_keys = set()
    mistakes  = []
    for r in frame_results:
        for m in r.get("mistakes", []):
            if m["key"] not in seen_keys:
                seen_keys.add(m["key"])
                mistakes.append(m)

    agg = build_result_dict(
        asana      = top_asana,
        confidence = round(avg_conf, 3),
        score      = avg_score,
        grade      = grade_from_score(avg_score),
        mistakes   = mistakes,
        keypoints  = frame_results[-1].get("keypoints", []),
    )
    return agg, str(out_path)


# ══════════════════════════════════════════════════════════════════════
#  HELPERS
# ══════════════════════════════════════════════════════════════════════

ASANA_STEPS: dict[str, list[dict]] = {
    "tadasana": [
        {"step": 1, "title": "Stand tall",        "instruction": "Stand with feet together, big toes touching, heels slightly apart."},
        {"step": 2, "title": "Engage legs",        "instruction": "Firm your thigh muscles, kneecaps lifted, inner ankles strong."},
        {"step": 3, "title": "Elongate spine",     "instruction": "Lengthen through the crown of your head. Chin parallel to floor."},
        {"step": 4, "title": "Relax shoulders",    "instruction": "Roll shoulders back and down. Arms relaxed at sides, palms forward."},
        {"step": 5, "title": "Breathe & hold",     "instruction": "Inhale deeply. Hold for 5–10 breaths, feeling rooted and tall."},
    ],
    "default": [
        {"step": 1, "title": "Prepare",            "instruction": "Start in a comfortable standing position."},
        {"step": 2, "title": "Align body",         "instruction": "Follow your instructor's alignment cues."},
        {"step": 3, "title": "Hold & breathe",     "instruction": "Maintain the pose for 5 steady breaths."},
        {"step": 4, "title": "Release",            "instruction": "Gently release and return to neutral."},
    ],
}


def grade_from_score(score: int) -> str:
    if score >= 95: return "A+"
    if score >= 85: return "A"
    if score >= 75: return "B"
    if score >= 65: return "C"
    if score >= 50: return "D"
    return "F"


def build_result_dict(
    asana: str,
    confidence: float,
    score: int,
    grade: str,
    mistakes: list,
    keypoints: list,
) -> dict:
    steps = ASANA_STEPS.get(asana.lower(), ASANA_STEPS["default"])
    return {
        "asana":      asana,
        "confidence": round(confidence, 3),
        "score":      score,
        "grade":      grade,
        "mistakes":   mistakes,
        "steps":      steps,
        "keypoints":  keypoints,
        "debug":      {"latency_ms": 0},
    }


def _empty_result() -> dict:
    return build_result_dict(
        asana      = "unknown",
        confidence = 0.0,
        score      = 0,
        grade      = "F",
        mistakes   = [],
        keypoints  = [],
    )
