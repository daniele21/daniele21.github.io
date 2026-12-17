---
title: "Local execution is not a privacy guarantee"
slug: "privacy-anonymization"
description: "A measured anonymization benchmark illustrates why protecting information requires more than choosing where a model runs."
summary: "A specific ambiguous-data run separates detector performance from system-level leakage."
category: "Research"
contentType: "Research update"
language: "en"
draft: true
demo: true
featured: false
cover: "/images/updates/privacy-anonymization.png"
coverAlt: "Measured system leakage rate in the selected Ambiguous PII benchmark run."
tags: ["local-ai"]
relatedProjects: []
relatedResearch: ["privacy-anonymization"]
canonicalResearch: "privacy-anonymization"
researchSections: [{"id":"overview","heading":"Local execution and effective protection","paragraphs":["Local anonymization aims to remove sensitive information before a document is used elsewhere. Keeping computation on a device can reduce external processing, but the output must still be evaluated against the information it was meant to remove.","The RedactGuard benchmark publishes run-level aggregates rather than original documents. Its separate detector and system metrics expose a distinction that is easy to miss in a deployment decision."]},{"id":"results","heading":"How the benchmark measures privacy","paragraphs":["The highlighted result uses the Ambiguous PII test set and a fixed Nemotron Nano 4B configuration. The published run included one inference failure among 48 attempted cases. Detector recall, system recall and leakage describe different properties of the evaluated pipeline.","The full explorer shows the remaining published datasets and model configurations. Comparisons across separately collected cohorts should be interpreted with their run context."]},{"id":"implications","heading":"Evaluate the whole pipeline","paragraphs":["A sensitive-data workflow needs a policy for missed identifiers, false positives and failed inference. Local deployment is only one part of that design decision. Evaluate the feasibility of deterministic checks and review against the data types and operational constraints."]},{"id":"boundary","heading":"What these results cannot establish","paragraphs":["The public aggregates describe selected quality runs, not an independently adjudicated population study. Observed p95 latency is not a repeated latency benchmark. No result here establishes complete anonymization or compliance with a particular legal regime."]}]
---

## Local execution and effective protection

Local anonymization aims to remove sensitive information before a document is used elsewhere. Keeping computation on a device can reduce external processing, but the output must still be evaluated against the information it was meant to remove.

The RedactGuard benchmark publishes run-level aggregates rather than original documents. Its separate detector and system metrics expose a distinction that is easy to miss in a deployment decision.

## How the benchmark measures privacy

The highlighted result uses the Ambiguous PII test set and a fixed Nemotron Nano 4B configuration. The published run included one inference failure among 48 attempted cases. Detector recall, system recall and leakage describe different properties of the evaluated pipeline.

The full explorer shows the remaining published datasets and model configurations. Comparisons across separately collected cohorts should be interpreted with their run context.

## Evaluate the whole pipeline

A sensitive-data workflow needs a policy for missed identifiers, false positives and failed inference. Local deployment is only one part of that design decision. Evaluate the feasibility of deterministic checks and review against the data types and operational constraints.

## What these results cannot establish

The public aggregates describe selected quality runs, not an independently adjudicated population study. Observed p95 latency is not a repeated latency benchmark. No result here establishes complete anonymization or compliance with a particular legal regime.

