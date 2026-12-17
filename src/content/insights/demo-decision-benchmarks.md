---
title: "A decision path deserves its own evaluation"
slug: "decision-benchmarks"
description: "Matched intent-classification results illustrate why the execution mechanism should be evaluated alongside model size."
summary: "Measure the decision mechanism and its fallback instead of optimizing model size alone."
category: "Research"
contentType: "Research update"
language: "en"
draft: true
demo: true
featured: false
cover: "/images/updates/decision-benchmarks.png"
coverAlt: "Intent classification accuracy for three matched configurations."
tags: ["local-ai"]
relatedProjects: []
relatedResearch: ["decision-benchmarks"]
canonicalResearch: "decision-benchmarks"
researchSections: [{"id":"overview","heading":"A decision may require a category, not an essay","paragraphs":["Routing a request or choosing a tool is often a bounded decision. The public MCB comparison shows configuration-level intent-classification accuracy on a shared benchmark signature."]},{"id":"results","heading":"Keep the evidence sources separate","paragraphs":["The highlighted Decisio and Korgis configurations use declared Q4_K_M quantization and 154 samples per configuration. The full explorer retains the separate local routing suite with reported latency, accuracy and validity; those aggregates are not merged with MCB."]},{"id":"implications","heading":"Define the decision contract","paragraphs":["A system can evaluate allowed actions, handling of invalid outputs, abstention and escalation before selecting an execution mechanism. More complex paths remain available for ambiguous inputs."]},{"id":"boundary","heading":"Limits of the published evidence","paragraphs":["Matching signatures do not establish a causal runtime effect or identical weights. The local routing publication is a partial provider subset; it does not release restricted JEV, TypeSafe or CLM numeric metrics or establish a direct comparison."]}]
---

## A decision may require a category, not an essay

Routing a request or choosing a tool is often a bounded decision. The public MCB comparison shows configuration-level intent-classification accuracy on a shared benchmark signature.

## Keep the evidence sources separate

The highlighted Decisio and Korgis configurations use declared Q4_K_M quantization and 154 samples per configuration. The full explorer retains the separate local routing suite with reported latency, accuracy and validity; those aggregates are not merged with MCB.

## Define the decision contract

A system can evaluate allowed actions, handling of invalid outputs, abstention and escalation before selecting an execution mechanism. More complex paths remain available for ambiguous inputs.

## Limits of the published evidence

Matching signatures do not establish a causal runtime effect or identical weights. The local routing publication is a partial provider subset; it does not release restricted JEV, TypeSafe or CLM numeric metrics or establish a direct comparison.

