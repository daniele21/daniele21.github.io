---
title: "From models to systems"
slug: "from-models-to-systems"
description: "Why the architecture around a model matters as much as the model itself."
category: "Engineering"
contentType: "Project update"
language: "en"
publishedAt: "2026-12-09"
draft: true
demo: true
featured: false
tags: ["architecture","runtime","engineering"]
summary: "A useful AI product requires more than a capable model: orchestration, evaluation, context and reliable execution matter."
cover: "/images/local-llm-server/architecture.png"
coverAlt: "Korgis architecture diagram"
relatedProjects: ["korgis","harnex"]
relatedResearch: ["inference-efficiency"]
---

## The model is one component

The model generates an output. A system determines how to gather context, manage tools, validate the result and recover when things go wrong.

## Separate the responsibilities

A harness can isolate orchestration from the inference runtime.

![Local LLM server architecture](/images/local-llm-server/architecture.png)

Keeping the boundaries clear helps us test and replace individual components.

## Evaluate the whole experience

A product is judged by the outcome it delivers, not simply the quality of an isolated model response. Evaluate the end-to-end task.
