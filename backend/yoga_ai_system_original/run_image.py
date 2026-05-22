"""
run_image.py — Analyse a single yoga image
==========================================
Usage:
    python run_image.py path/to/image.jpg
    python run_image.py path/to/image.jpg --save result.jpg
"""

import sys
import cv2
import argparse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from src.core.pipeline import YogaInferencePipeline


def main():
    parser = argparse.ArgumentParser(description='Yoga AI Image Analysis')
    parser.add_argument('image',      help='Path to input image')
    parser.add_argument('--model',    default='models/yoga_model.pkl')
    parser.add_argument('--yolo',     default='yolov8s-pose.pt')
    parser.add_argument('--configs',  default='configs/asana_configs')
    parser.add_argument('--save',     default=None,  help='Save annotated image to this path')
    parser.add_argument('--no_show',  action='store_true', help='Do not open display window')
    args = parser.parse_args()

    # Load image
    if not Path(args.image).exists():
        print(f"ERROR: Image not found: {args.image}")
        sys.exit(1)

    frame = cv2.imread(args.image)
    if frame is None:
        print(f"ERROR: Could not read image: {args.image}")
        sys.exit(1)

    # Resize if very large
    h, w = frame.shape[:2]
    if max(h, w) > 1920:
        scale = 1920 / max(h, w)
        frame = cv2.resize(frame, (int(w*scale), int(h*scale)))

    # Init pipeline
    pipe = YogaInferencePipeline(
        model_path  = args.model,
        yolo_model  = args.yolo,
        configs_dir = args.configs,
    )

    # Process
    result = pipe.process_frame(frame)

    # Print results
    print("\n" + "="*50)
    print("  ANALYSIS RESULT")
    print("="*50)
    print(f"  Status    : {result['status']}")
    print(f"  Pose      : {result['pose_name'] or 'Not recognized'}")
    print(f"  Score     : {result['score']:.1f}/100")
    print(f"  Grade     : {result['grade']}")
    print(f"  Decision  : {result['decision']}")
    if result['feedback']:
        fb = result['feedback']
        print(f"  Phase     : {fb.get('phase', '-')}")
        if fb.get('corrections'):
            print("  Corrections:")
            for c in fb['corrections']:
                print(f"    - {c}")
    print("="*50 + "\n")

    # Save / show
    out_frame = result['frame']

    if args.save:
        cv2.imwrite(args.save, out_frame)
        print(f"Saved annotated image → {args.save}")

    if not args.no_show:
        cv2.imshow('Yoga AI — Image Analysis (press any key to close)', out_frame)
        cv2.waitKey(0)
        cv2.destroyAllWindows()


if __name__ == '__main__':
    main()
