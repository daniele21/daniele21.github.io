# Image Generation — public visual evidence

This is an opt-in publication of the approved Kandinsky showcase, run
`bc9ce5f3-9bac-47bc-9953-5e92a6335da8`. It extends the existing MEASURE
benchmark selector, not the homepage structure.

## Publish from the local benchmark

From the image-generation benchmark directory (with its Pillow environment):

```bash
SITE="$HOME/Projects/daniele21.github.io"
uv run --no-sync python "$SITE/scripts/export-image-generation-evidence.py" \
  --results results \
  --review results/showcase-review-deepzoom-02 \
  --video results/showcase-video-editorial-01
```

The exporter checks the 60 valid rows, the review and storyboard identities,
the exact five selected candidates, source relationships, dimensions and
SHA-256 hashes. It publishes only the selected five triplets as lossless
RGB WebP at their original dimensions, small thumbnails, the actual video,
and a provenance manifest. It refuses to overwrite an existing destination.
Do not publish local paths or unrelated benchmark output.

```bash
cd "$SITE"
npm ci
npm run verify
npm run dev
```

Inspect MEASURE → Image Gen on desktop and mobile, each subject, baseline
and zoom, slider keyboard and pointer input, video open/close, and switching
back to the other benchmarks. Only after review commit
`public/evidence/image-generation/v1/` on the feature branch.

No published manifest means the tab remains unpublished; a partial export
fails the build. The page labels the evidence as partial/visual, not a
controlled efficiency or fidelity benchmark. No aggregate quality score,
native 4K superiority or performance claims are made.
