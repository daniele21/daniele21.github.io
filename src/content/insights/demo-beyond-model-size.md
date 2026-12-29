---
title: "Beyond model size"
slug: "beyond-model-size"
description: "What to look for when comparing local language models."
category: "Research"
contentType: "Research update"
language: "en"
publishedAt: "2026-12-12"
draft: true
demo: true
featured: false
cover: "/images/updates/model-capability.png"
coverAlt: "Measured quality versus median latency for three matched local configurations."
tags: ["benchmark","quality","latency","inference"]
summary: "A useful local model is defined by the trade-off between task quality, latency and resource requirements, not parameter count alone."
relatedProjects: ["korgis"]
relatedResearch: ["model-capability"]
---

## Start with the task

A model that performs well on one benchmark may not be the best fit for a particular product. Start with representative tasks and define the minimum quality that matters.

## Measure the constraints

Compare memory, time to first token, generation speed and output quality under comparable configurations. Document the hardware and quantization so the comparison can be reproduced.

## Make the trade-off visible

The linked Model Capability Benchmark contains measured results, methodology and evidence boundaries. A Pareto frontier can help identify configurations that deserve further investigation; matched cohorts matter more than an aggregate ranking.

