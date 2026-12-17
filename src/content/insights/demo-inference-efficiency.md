---
title: "Faster Qwen4 inference. Same model, same Mac."
slug: "inference-efficiency"
description: "Measured Qwen4 inference optimization on Apple M6: comparison with DwarfStar, phase-aware cache, worker scheduling and Metal profiling."
category: "Research"
contentType: "Research update"
language: "en"
publishedAt: "2026-12-11"
draft: true
demo: true
featured: false
cover: "/images/updates/inference-efficiency.png"
coverAlt: "Six matched Qwen4 decode-speed trial pairs before and after tuning."
tags: ["inference","Qwen4"]
relatedProjects: ["korgis","korgis-native"]
relatedResearch: ["inference-efficiency"]
canonicalResearch: "inference-efficiency"
researchSections: [{"id":"overview","heading":"Overview","paragraphs":["DwarfStar versus Korgis Native tuned for M6. Same Qwen4 checkpoint, same Mac mini M6."]},{"id":"performance-comparison","heading":"A much narrower observed speed range.","paragraphs":["All twelve benchmark trials are retained, including the slow reference runs."]},{"id":"method","heading":"Three targeted changes. No new weights.","paragraphs":["One combined research configuration; local mechanism metrics do not add up to the measured end-to-end gain."]},{"id":"cache-explorer","heading":"Not every optimization makes inference faster.","paragraphs":["More cache. Less I/O. Not more speed."]},{"id":"reproducibility","heading":"Keep the 1 → 2 GiB reference profile.","paragraphs":["Four Utility workers, ordered bitmap, chunk 128, original mixed GGUF and original kernels. No further quantization."]}]
---

## Overview

DwarfStar versus Korgis Native tuned for M6. Same Qwen4 checkpoint, same Mac mini M6.

## A much narrower observed speed range.

All twelve benchmark trials are retained, including the slow reference runs.

## Three targeted changes. No new weights.

One combined research configuration; local mechanism metrics do not add up to the measured end-to-end gain.

## Not every optimization makes inference faster.

More cache. Less I/O. Not more speed.

## Keep the 1 → 2 GiB reference profile.

Four Utility workers, ordered bitmap, chunk 128, original mixed GGUF and original kernels. No further quantization.

