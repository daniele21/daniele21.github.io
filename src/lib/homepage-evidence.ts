/**
 * Homepage lab evidence, derived at build time from the published evidence
 * files. Nothing here is hand-typed: if a source changes, the homepage follows.
 */
import liveSnapshot from '../../public/evidence/model-capability/v2/advanced.json';
import privacySummary from '../../public/evidence/privacy-anonymization/v1/portfolio-summary.json';
import { buildView, homeLead, liveSummary, LIVE_PATH } from './mcb-observatory.mjs';
import { before, after, mean, median, evidence as runtimeEvidence } from '../content/research/inferenceEfficiency';

const it = (n: number, digits: number) =>
  new Intl.NumberFormat('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }).format(n);
const pct = (ratio: number) => `${ratio >= 0 ? '+' : '-'}${it(Math.abs(ratio) * 100, 1)}%`;

/** Live MCB Advanced cohort: the published Pareto frontier, refreshed by the daily sync. */
export function modelEvidence() {
  const view = buildView(liveSnapshot);
  return { view, lead: homeLead(view), live: liveSummary(liveSnapshot), href: LIVE_PATH, pinnedHref: 'research/model-capability/' };
}

/** Same checkpoint, same Mac mini, different runtime builds. */
export function runtimeEvidenceSummary() {
  const meanGain = mean(after) / mean(before) - 1;
  const medianGain = median(after.map((v, i) => v / before[i])) - 1;
  return {
    mean: pct(meanGain),
    median: pct(medianGain),
    pairs: before.length,
    model: runtimeEvidence.fixture.model as string,
    hardware: runtimeEvidence.fixture.hardware as string,
    href: 'research/inference-efficiency/',
  };
}

const datasetLabels: Record<string, string> = {
  realistic: 'Realistici',
  healthcare: 'Sanitari',
  ambiguous: 'Ambigui',
  challenge: 'Difficili',
};

/** RedactGuard anonymization benchmark: only datasets with published runs. */
export function privacyEvidence() {
  const published = (privacySummary as any).datasets.filter((d: any) => d.results_status === 'published');
  const order = ['realistic', 'healthcare', 'ambiguous', 'challenge'];
  const datasets = published
    .sort((a: any, b: any) => order.indexOf(a.id) - order.indexOf(b.id))
    .map((d: any) => datasetLabels[d.id] ?? d.title);
  return { datasets, href: 'research/privacy-anonymization/' };
}
