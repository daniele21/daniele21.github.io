#!/usr/bin/env python3
"""Publish a reviewed local image-generation run without copying private paths."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import shutil
import tempfile

from PIL import Image

SITE = Path(__file__).resolve().parents[1]
ROLES = {"original": 1024, "control": 4096, "refined": 4096}
MODELS = {"flux": "FLUX.3 Klein", "qwen": "Qwen Image 2.1 Turbo"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def export(results, review, video, destination):
    catalog = read_json(review / "candidates.json")
    storyboard = read_json(video / "storyboard.json")
    meta = read_json(video / "metadata.json")
    run_id = storyboard["runId"]
    require(catalog["runId"] == meta["runId"] == run_id, "Run IDs do not match")
    require(run_id == "bc9ce5f3-9bac-47bc-9953-5e92a6335da8", "Expected the approved showcase run")
    require(meta["status"] == "complete" and meta["durationSeconds"] == 25 and meta["frames"] == 625,
            "Expected the approved completed 25s video")
    run = (results / run_id).resolve()
    with (run / "evidence.csv").open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    require(len(rows) == 60 and all(r["valid"].lower() == "true" for r in rows),
            "Expected 60 valid artifacts")
    require(len({r["prompt_id"] for r in rows}) == 10, "Expected 10 prompts")
    by_id = {r["artifact_id"]: r for r in rows}
    require(len(by_id) == 60, "Duplicate artifact IDs")
    candidates = {c["id"]: c for c in catalog["candidates"]}
    require(len(candidates) == 120, "Expected 120 reviewed crops")
    scenes = storyboard["scenes"]
    require([s["candidateId"] for s in scenes] ==
            ["pair-09:roi6", "pair-15:roi5", "pair-13:roi3", "pair-19:roi4", "pair-06:roi4"],
            "Unexpected editorial selection")
    require(not destination.exists(), f"Destination already exists: {destination}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as temp:
        out = Path(temp) / "assets"
        out.mkdir()
        items = []
        for i, scene in enumerate(scenes):
            c = candidates[scene["candidateId"]]
            require(c["artifacts"] == scene["artifacts"] and c["region"] == scene["region"],
                    "Storyboard and review differ")
            item = {"id": c["id"], "name": scene["title"], "generator": MODELS[c["model"]],
                    "region": {k: c["region"][k] for k in ("x", "y", "zoom")},
                    "promptId": c["promptId"], "artifacts": {}}
            for role, size in ROLES.items():
                ref = c["artifacts"][role]
                row = by_id[ref["id"]]
                require(row["artifact_sha256"] == ref["sha256"], "CSV provenance mismatch")
                source = (run / row["artifact_path"]).resolve()
                require(source.is_relative_to(run) and sha(source) == ref["sha256"], "Artifact hash mismatch")
                if role != "original":
                    key = "interpolation" if role == "control" else "kandinsky_imagesr"
                    metadata = json.loads(row["provider_metadata"])[key]
                    require(metadata["source_artifact_id"] == c["artifacts"]["original"]["id"],
                            "Not a same-source comparison")
                filename = f"{i+1:02d}-{role}.webp"
                with Image.open(source) as image:
                    require(image.size == (size, size), "Unexpected source size")
                    rgb = image.convert("RGB")
                    rgb.save(out / filename, lossless=True, method=4)
                    with Image.open(out / filename) as encoded:
                        require(encoded.convert("RGB").tobytes() == rgb.tobytes(), "Pixel mismatch")
                    if role == "original":
                        rgb.thumbnail((256, 256))
                        rgb.save(out / f"{i+1:02d}-thumb.webp", quality=88)
                item["artifacts"][role] = {"file": filename, "id": ref["id"],
                                            "sourceSha256": ref["sha256"], "sha256": sha(out / filename)}
            item["thumbnail"] = f"{i+1:02d}-thumb.webp"
            items.append(item)
        shutil.copyfile(video / "video.mp4", out / "video.mp4")
        with Image.open(video / "thumbnail.png") as image:
            image.thumbnail((432, 540))
            image.convert("RGB").save(out / "poster.webp", quality=90)
        manifest = {"version": 1, "runId": run_id, "prompts": 10, "triplets": 20,
                    "artifacts": 60, "reviewedCrops": 120, "items": items,
                    "video": {"file": "video.mp4", "poster": "poster.webp",
                              "duration": 25, "sha256": sha(out / "video.mp4")},
                    "limitations": "Editorial examples; generated details are not verified ground truth. No native 4K or efficiency comparison."}
        (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        out.rename(destination)
    print(f"Published {len(items)} verified triplets and video to {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--results", required=True, type=Path)
    parser.add_argument("--review", required=True, type=Path)
    parser.add_argument("--video", required=True, type=Path)
    args = parser.parse_args()
    export(args.results, args.review, args.video, SITE / "public/evidence/image-generation/v1")
