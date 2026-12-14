# Mobile Editorial V3 — dev adaptation

The dev branch already has a phone-native MobileHome component with anchored navigation, an application rail, and shared benchmark explorer. Integrate the editorial spacing and surfaces there instead of overwriting newer dev work with the master-based PR #35.

- Seven independently recognizable chapters; 48–64px vertical rhythm, adaptive gutters, larger headings, navy Lab and semantic light/dark surfaces.
- Applications and infrastructure are now separate chapters; keep the existing phone-native order, project links, rail, original media and research index.
- Preserve the existing desktop, evidence data, legacy anchor mappings and mobile navigation.
- Updated Playwright checks cover 320, 360, 390, 430, 640, 768 and 1440 widths in both themes, including spacing and surface separation.
