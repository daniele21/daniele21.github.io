# Editorial V3 — inner pages

The mobile homepage uses a distinct phone-native flow. Inner routes keep their canonical document structure and use a separate, mobile-only editorial stylesheet.

## Coverage
- Infrastructure: Korgis, Korgis Native, Harnex, Decisio, Local ASR.
- Products: ClosedRoom, Aura Finance, RedactGuard desktop and Android.
- Research library, research track pages and inference efficiency case study.
- About and Insights.
- Connect remains an intentionally separate mobile-first digital business card; privacy, thank-you and internal templates are not editorial pages.

## Changes
Adaptive gutters; 48–64px chapters; restrained heading scale; no nested shell around evidence; semantically distinct surfaces; less scroll-reveal dependence; sticky section navigation with anchor offset. Preserve actual product screenshots, content, benchmark provenance, and desktop CSS. Resolve duplicate internal anchor IDs in legacy Korgis, Aura and RedactGuard components while keeping existing public anchor IDs.

## Verification
Extend existing project-page screenshot checks to Native and Android and a dark 430px viewport. Record chapter spacing and duplicate IDs. Existing research, home and digital card workflows remain available. No production deployment until staging is reviewed.
