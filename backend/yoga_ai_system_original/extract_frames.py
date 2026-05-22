"""
extract_frames.py — Video → Dataset Frame Extractor (Angle-Aware)
==================================================================
Reads videos from:
    videos_dataset/<pose_name>/<video_file>.mp4

Extracts frames and saves them to:
    dataset/<pose_name>/right/<angle>/frame_00001.jpg
    dataset/<pose_name>/wrong/<angle>/frame_00001.jpg

VIDEO NAMING RULES (use these names for your videos):
─────────────────────────────────────────────────────
Pose label  → include 'right'/'correct' OR 'wrong'/'incorrect' in filename
Camera angle → include angle in filename:
    front       → 'front'
    left 45°    → 'left_45' or 'left45'
    right 45°   → 'right_45' or 'right45'
    side 90°    → 'side_90' or 'side90' or 'side'
    back view   → 'back'

EXAMPLES (good filenames):
    tadasana_right_front.mp4            → dataset/tadasana/right/front/
    tadasana_correct_side_90.mp4        → dataset/tadasana/right/side_90/
    tadasana_wrong_bent_knee_front.mp4  → dataset/tadasana/wrong/front/
    vrikshasana_right_left_45.mp4       → dataset/vrikshasana/right/left_45/
    trikonasana_wrong_back.mp4          → dataset/trikonasana/wrong/back/

If angle is not in filename → saved to dataset/<pose>/right/ (no angle subfolder)
If label not in filename    → script asks you right or wrong

USAGE:
    python extract_frames.py                     # process all videos
    python extract_frames.py --pose tadasana     # one pose only
    python extract_frames.py --fps 3             # frames per second (default 3)
    python extract_frames.py --max 200           # max frames per video (default 300)
    python extract_frames.py --auto              # no questions, unknown = right/front
"""

import cv2
import os
import sys
import argparse
from pathlib import Path

# ── CONFIG ────────────────────────────────────────────────────────────────────
DEFAULT_FPS   = 3      # Extract 3 frames per second
MAX_PER_VIDEO = 300    # Max frames saved per video
MIN_SHARPNESS = 60.0   # Skip blurry frames (Laplacian variance)
MIN_DIFF      = 0.015  # Skip near-duplicate frames
JPG_QUALITY   = 95

# ── TERMINAL COLOURS ──────────────────────────────────────────────────────────
G = '\033[92m'   # green
Y = '\033[93m'   # yellow
R = '\033[91m'   # red
B = '\033[94m'   # blue
W = '\033[97m'   # white
BOLD = '\033[1m'
RST  = '\033[0m'

# ── ALL CYP POSES ─────────────────────────────────────────────────────────────
ALL_POSES = [
    'tadasana', 'vrikshasana', 'trikonasana', 'ardha_chakrasana', 'pada_hastasana',
    'kati_chakrasana', 'hastapadangushtasana',
    'sukhasana', 'ardha_matsyendrasana', 'paschimottanasana',
    'bhujangasana', 'shalabhasana', 'dhanurasana', 'makarasana',
    'uttanapadasana', 'pavanamuktasana', 'setubandhasana', 'shavasana',
]

# ── ANGLE DETECTION MAP ───────────────────────────────────────────────────────
# keyword in filename → folder name in dataset
ANGLE_MAP = {
    'front':    'front',
    'left_45':  'left_45',
    'left45':   'left_45',
    'right_45': 'right_45',
    'right45':  'right_45',
    'side_90':  'side_90',
    'side90':   'side_90',
    'side':     'side_90',
    'back':     'back',
}

# ── LABEL DETECTION ───────────────────────────────────────────────────────────
RIGHT_KW = ['right', 'correct', 'good', 'proper']
WRONG_KW = ['wrong', 'incorrect', 'bad', 'mistake', 'error', 'bent', 'improper']


# ─────────────────────────────────────────────────────────────────────────────
# DETECT label (right/wrong) from filename
# ─────────────────────────────────────────────────────────────────────────────
def detect_label(stem: str) -> str | None:
    s = stem.lower()
    for kw in WRONG_KW:
        if kw in s:
            return 'wrong'
    for kw in RIGHT_KW:
        if kw in s:
            return 'right'
    return None   # unknown


# ─────────────────────────────────────────────────────────────────────────────
# DETECT angle from filename
# ─────────────────────────────────────────────────────────────────────────────
def detect_angle(stem: str) -> str | None:
    s = stem.lower()
    # Check longer keywords first to avoid 'side' matching before 'side_90'
    for kw in sorted(ANGLE_MAP.keys(), key=len, reverse=True):
        if kw in s:
            return ANGLE_MAP[kw]
    return None   # unknown angle → no subfolder


# ─────────────────────────────────────────────────────────────────────────────
# QUALITY FILTERS
# ─────────────────────────────────────────────────────────────────────────────
def sharpness(frame) -> float:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())

def frame_diff(f1, f2) -> float:
    if f1 is None:
        return 1.0
    g1 = cv2.cvtColor(f1, cv2.COLOR_BGR2GRAY).astype(float)
    g2 = cv2.cvtColor(f2, cv2.COLOR_BGR2GRAY).astype(float)
    return float(abs(g1 - g2).mean() / 255.0)


# ─────────────────────────────────────────────────────────────────────────────
# EXTRACT ONE VIDEO
# ─────────────────────────────────────────────────────────────────────────────
def extract_video(
    video_path:  Path,
    output_dir:  Path,
    target_fps:  float,
    max_frames:  int,
) -> tuple[int, int]:

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        print(f"  {R}ERROR: Cannot open {video_path.name}{RST}")
        return 0, 0

    vid_fps      = cap.get(cv2.CAP_PROP_FPS) or 30
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    duration     = total_frames / vid_fps
    interval     = max(1, int(round(vid_fps / target_fps)))

    output_dir.mkdir(parents=True, exist_ok=True)
    existing = len(list(output_dir.glob('*.jpg')))

    saved, skipped, idx = 0, 0, 0
    prev = None

    print(f"\n  {B}▶ {video_path.name}{RST}")
    print(f"    {duration:.0f}s video | {vid_fps:.0f} fps | "
          f"extract every {interval} frames | saving to → {output_dir}")

    while cap.isOpened() and saved < max_frames:
        ret, frame = cap.read()
        if not ret:
            break
        idx += 1
        if idx % interval != 0:
            continue

        # Blur filter
        if sharpness(frame) < MIN_SHARPNESS:
            skipped += 1
            continue

        # Duplicate filter
        if frame_diff(prev, frame) < MIN_DIFF:
            skipped += 1
            continue

        fname = f"{video_path.stem}_{existing + saved + 1:05d}.jpg"
        cv2.imwrite(str(output_dir / fname), frame,
                    [cv2.IMWRITE_JPEG_QUALITY, JPG_QUALITY])
        prev  = frame.copy()
        saved += 1

        pct = min(idx / max(total_frames, 1) * 100, 100)
        print(f"\r    {pct:5.1f}%  saved={saved}  skipped={skipped}",
              end='', flush=True)

    cap.release()
    print(f"\r    {G}✓ saved={saved}  skipped(blur/dup)={skipped}{RST}          ")
    return saved, skipped


# ─────────────────────────────────────────────────────────────────────────────
# ASK USER when label or angle unknown
# ─────────────────────────────────────────────────────────────────────────────
def ask_label(video_path: Path) -> str:
    print(f"\n  {Y}? Cannot detect RIGHT/WRONG from: {video_path.name}{RST}")
    print("    Type  r  = correct pose  |  w  = wrong/incorrect pose")
    while True:
        c = input("    Your choice (r/w): ").strip().lower()
        if c in ('r', 'right'):   return 'right'
        if c in ('w', 'wrong'):   return 'wrong'

def ask_angle(video_path: Path) -> str | None:
    print(f"\n  {Y}? Cannot detect ANGLE from: {video_path.name}{RST}")
    print("    1=front  2=left_45  3=right_45  4=side_90  5=back  0=no subfolder")
    opts = {
        '1': 'front', '2': 'left_45', '3': 'right_45',
        '4': 'side_90', '5': 'back', '0': None
    }
    while True:
        c = input("    Your choice (0-5): ").strip()
        if c in opts:
            return opts[c]


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────
def run(
    videos_root:  str   = 'videos_dataset',
    dataset_root: str   = 'dataset',
    target_fps:   float = DEFAULT_FPS,
    max_frames:   int   = MAX_PER_VIDEO,
    pose_filter:  str   = None,
    auto_mode:    bool  = False,
):
    vroot = Path(videos_root)
    droot = Path(dataset_root)

    if not vroot.exists():
        print(f"\n{R}ERROR: '{vroot}' folder not found.{RST}")
        print("Put your videos inside:  videos_dataset/<pose_name>/your_video.mp4")
        sys.exit(1)

    poses = [pose_filter] if pose_filter else ALL_POSES

    print(f"\n{BOLD}{'='*65}{RST}")
    print(f"{BOLD}  YOGA AI — VIDEO FRAME EXTRACTOR{RST}")
    print(f"{BOLD}{'='*65}{RST}")
    print(f"  Videos in   : {vroot.absolute()}")
    print(f"  Frames out  : {droot.absolute()}")
    print(f"  Target FPS  : {target_fps}")
    print(f"  Max / video : {max_frames}")
    print(f"{BOLD}{'='*65}{RST}")

    total_saved = 0
    total_skip  = 0
    vid_count   = 0

    for pose in poses:
        pose_vid_dir = vroot / pose
        if not pose_vid_dir.exists():
            continue

        videos = sorted(
            list(pose_vid_dir.glob('*.mp4')) +
            list(pose_vid_dir.glob('*.avi')) +
            list(pose_vid_dir.glob('*.mov')) +
            list(pose_vid_dir.glob('*.mkv')) +
            list(pose_vid_dir.glob('*.MP4')) +
            list(pose_vid_dir.glob('*.MOV'))
        )
        if not videos:
            continue

        print(f"\n{BOLD}📂 {pose.upper()}  ({len(videos)} video(s)){RST}")
        print(f"  {'─'*55}")

        for vp in videos:
            vid_count += 1
            stem = vp.stem

            # ── Detect label (right / wrong) ──────────────────────
            label = detect_label(stem)
            if label is None:
                if auto_mode:
                    label = 'right'
                    print(f"  {Y}Auto → right/: {vp.name}{RST}")
                else:
                    label = ask_label(vp)

            # ── Detect angle ──────────────────────────────────────
            angle = detect_angle(stem)
            if angle is None:
                if auto_mode:
                    angle = 'front'
                    print(f"  {Y}Auto → front/: {vp.name}{RST}")
                else:
                    angle = ask_angle(vp)

            # ── Build output path ─────────────────────────────────
            if angle:
                out_dir = droot / pose / label / angle
            else:
                out_dir = droot / pose / label

            s, sk = extract_video(vp, out_dir, target_fps, max_frames)
            total_saved += s
            total_skip  += sk

    # ── Summary ──────────────────────────────────────────────────────────────
    print(f"\n{BOLD}{'='*65}{RST}")
    print(f"{BOLD}  EXTRACTION COMPLETE{RST}")
    print(f"{BOLD}{'='*65}{RST}")
    print(f"  Videos processed  : {vid_count}")
    print(f"  {G}Frames saved      : {total_saved}{RST}")
    print(f"  Frames skipped    : {total_skip}  (blurry / duplicate)")

    print(f"\n{BOLD}Saved frames per pose:{RST}")
    print(f"  {'Pose':<30} {'Label':<8} {'Angle':<12} {'Images':>7}")
    print(f"  {'─'*60}")

    for pose in poses:
        pose_dir = droot / pose
        if not pose_dir.exists():
            continue
        for label in ['right', 'wrong']:
            label_dir = pose_dir / label
            if not label_dir.exists():
                continue
            # Check angle subfolders
            angle_dirs = [d for d in label_dir.iterdir() if d.is_dir()]
            if angle_dirs:
                for ad in sorted(angle_dirs):
                    n = len(list(ad.glob('*.jpg')))
                    if n > 0:
                        clr = G if n >= 50 else Y
                        print(f"  {pose:<30} {label:<8} {ad.name:<12} {clr}{n:>7}{RST}")
            else:
                n = len(list(label_dir.glob('*.jpg')))
                if n > 0:
                    clr = G if n >= 50 else Y
                    print(f"  {pose:<30} {label:<8} {'(flat)':<12} {clr}{n:>7}{RST}")

    print(f"\n{BOLD}Next step → train:{RST}")
    print("  python train_model.py\n")


# ─────────────────────────────────────────────────────────────────────────────
# CLI
# ─────────────────────────────────────────────────────────────────────────────
def main():
    p = argparse.ArgumentParser(
        description='Extract yoga video frames into dataset/ with angle subfolders',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Video naming examples:
  tadasana_right_front.mp4           → dataset/tadasana/right/front/
  tadasana_correct_side_90.mp4       → dataset/tadasana/right/side_90/
  tadasana_wrong_bent_knee_front.mp4 → dataset/tadasana/wrong/front/
  vrikshasana_right_left_45.mp4      → dataset/vrikshasana/right/left_45/
        """
    )
    p.add_argument('--videos_dir',  default='videos_dataset', help='Videos input folder')
    p.add_argument('--dataset_dir', default='dataset',        help='Dataset output folder')
    p.add_argument('--fps',         default=3,   type=float,  help='Frames per second to extract (default: 3)')
    p.add_argument('--max',         default=300, type=int,    help='Max frames per video (default: 300)')
    p.add_argument('--pose',        default=None,             help='Process one pose only, e.g. tadasana')
    p.add_argument('--auto',        action='store_true',      help='No prompts. Unknown label→right, unknown angle→front')
    args = p.parse_args()

    run(
        videos_root  = args.videos_dir,
        dataset_root = args.dataset_dir,
        target_fps   = args.fps,
        max_frames   = args.max,
        pose_filter  = args.pose,
        auto_mode    = args.auto,
    )


if __name__ == '__main__':
    main()
