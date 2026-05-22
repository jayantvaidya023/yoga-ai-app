"""
prepare_dataset.py — Dataset Validation & Structure Creator
============================================================
Run this FIRST before training.
Checks your dataset, shows what's missing, creates folder structure.

Usage:
    python prepare_dataset.py
    python prepare_dataset.py --create_structure     # Create missing folders
    python prepare_dataset.py --diagnose             # Just diagnose
"""

import sys
import argparse
from pathlib import Path
import yaml


# All CYP asana folder names
CYP_ASANAS = [
    # Standing (you have data for first 5)
    'tadasana', 'vrikshasana', 'trikonasana', 'ardha_chakrasana', 'pada_hastasana',
    'kati_chakrasana', 'hastapadangushtasana',
    # Seated
    'sukhasana', 'ardha_matsyendrasana', 'paschimottanasana',
    # Prone
    'bhujangasana', 'shalabhasana', 'dhanurasana', 'makarasana',
    # Supine
    'uttanapadasana', 'pavanamuktasana', 'setubandhasana', 'shavasana',
]

ANGLES = ['front', 'left_45', 'right_45', 'side_90', 'back']

GREEN  = '\033[92m'
YELLOW = '\033[93m'
RED    = '\033[91m'
RESET  = '\033[0m'
BOLD   = '\033[1m'


def count_images(folder: Path) -> int:
    return len(list(folder.rglob('*.jpg'))) + len(list(folder.rglob('*.png')))


def diagnose(dataset_root: str):
    root = Path(dataset_root)

    print(f"\n{BOLD}{'='*65}{RESET}")
    print(f"{BOLD}  YOGA AI — DATASET DIAGNOSTIC{RESET}")
    print(f"{BOLD}{'='*65}{RESET}")
    print(f"  Dataset root: {root.absolute()}\n")

    if not root.exists():
        print(f"{RED}ERROR: Dataset folder not found: {root}{RESET}")
        print("  Run with --create_structure to create it.")
        return

    total_images = 0
    issues       = []
    ready_poses  = []

    for asana in CYP_ASANAS:
        pose_dir  = root / asana
        right_dir = pose_dir / 'right'
        wrong_dir = pose_dir / 'wrong'

        right_count = count_images(right_dir)
        wrong_count = count_images(wrong_dir)
        total_count = right_count + wrong_count
        total_images += total_count

        if total_count == 0:
            status = f"{RED}[NO DATA]{RESET}"
            issues.append(f"No images for: {asana}")
        elif right_count < 50:
            status = f"{YELLOW}[LOW DATA]{RESET}"
            issues.append(f"Need more images for: {asana} (right={right_count}, want 100+)")
        else:
            status = f"{GREEN}[READY]{RESET}"
            ready_poses.append(asana)

        print(f"  {asana:35s} {status:20s} "
              f"right={right_count:4d}  wrong={wrong_count:4d}")

    print(f"\n{BOLD}Summary:{RESET}")
    print(f"  Total images   : {total_images}")
    print(f"  Ready poses    : {len(ready_poses)}/{len(CYP_ASANAS)}")
    print(f"  Minimum needed : 50 right + 20 wrong per pose to train")

    if issues:
        print(f"\n{YELLOW}Issues to fix:{RESET}")
        for issue in issues[:10]:
            print(f"  - {issue}")

    print(f"\n{BOLD}Next steps:{RESET}")
    if len(ready_poses) == 0:
        print(f"  1. Add images to dataset/ (see DATASET_GUIDE.md)")
        print(f"  2. Run: python prepare_dataset.py")
        print(f"  3. Run: python train_model.py")
    elif len(ready_poses) < 5:
        print(f"  1. Add more images (currently only {len(ready_poses)} poses ready)")
        print(f"  2. Run: python train_model.py (will train on available poses)")
    else:
        print(f"  Run: python train_model.py")

    print()


def create_structure(dataset_root: str):
    root = Path(dataset_root)
    root.mkdir(parents=True, exist_ok=True)

    print(f"\n{BOLD}Creating folder structure in: {root.absolute()}{RESET}\n")

    for asana in CYP_ASANAS:
        for corr in ['right', 'wrong']:
            for angle in ANGLES:
                folder = root / asana / corr / angle
                folder.mkdir(parents=True, exist_ok=True)

        # Also create flat right/wrong folders (simpler collection)
        (root / asana / 'right').mkdir(parents=True, exist_ok=True)
        (root / asana / 'wrong').mkdir(parents=True, exist_ok=True)

        print(f"  {GREEN}✓{RESET} {asana}/")

    print(f"\n{GREEN}Structure created!{RESET}")
    print("\nPlace images in:")
    print("  dataset/<asana_name>/right/  ← correct pose images")
    print("  dataset/<asana_name>/wrong/  ← incorrect pose images")
    print("\nYou can use subfolders per angle too:")
    print("  dataset/<asana_name>/right/front/")
    print("  dataset/<asana_name>/right/side_90/")
    print()


def main():
    parser = argparse.ArgumentParser(description='Yoga AI Dataset Preparation')
    parser.add_argument('--dataset_path',    default='./dataset')
    parser.add_argument('--diagnose',        action='store_true', default=True)
    parser.add_argument('--create_structure',action='store_true')
    args = parser.parse_args()

    if args.create_structure:
        create_structure(args.dataset_path)

    diagnose(args.dataset_path)


if __name__ == '__main__':
    main()
