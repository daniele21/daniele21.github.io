/**
 * Homepage lab evidence, derived at build time from the published evidence
 * files. Nothing here is hand-typed: if a source changes, the homepage follows.
 */
import overview from '../../public/evidence/model-capability/v1/overview.json';
import privacySummary from '../../public/evidence/privacy-anonymization/v1/portfolio-summary.json';
import { selectModelLead } from './research-lead-evidence.mjs';
import { before, after, mean, median, evidence as runtimeEvidence } from '../content/research/inferenceEfficiency';

const it = (n: number, digits: number) =>
  new Intl.NumberFormat('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false }).format(n);
const pct = (ratio: number) => `${ratio >= 0 ? '+' : '-'}${it(Math.abs(ratio) * 100, 1)}%`;

/** Matched local MCB cohort: quality versus observed median latency. */
export function modelEvidence() {
  const lead = selectModelLead(overview);
  const rows = [...lead.rows]
    .map((row: any) => ({
      key: row.model_key as string,
      label: (row.label as string).replace(/ A\dB$/, ''),
      quality: row.overall_quality_score as number,
      latencyS: row.latency_p50_ms / 1000,
    }))
    .sort((a, b) => b.quality - a.quality);
  const best = rows[0];
  const fastestGood = rows.find((r) => r.latencyS < best.latencyS && r !== best) ?? rows[1];
  // Use the displayed (one-decimal) values so the headline matches what readers see.
  const round1 = (n: number) => Math.round(n * 10) / 10;
  const qualityGap = round1(best.quality) - round1(fastestGood.quality);
  const speedRatio = best.latencyS / fastestGood.latencyS;
  return {
    rows: rows.map((r) => ({ ...r, qualityText: it(r.quality, 1), latencyText: `${it(r.latencyS, 2)} s` })),
    highlightKey: fastestGood.key,
    headline: `${it(qualityGap, 1)} punti in meno, ${speedRatio < Math.round(speedRatio) ? 'quasi' : 'più di'} ${Math.round(speedRatio)} volte più veloce.`,
    hardware: lead.hardware as string,
    memoryGiB: Math.round(lead.memory_bytes / 1024 ** 3),
    cases: lead.cases as number,
    href: 'research/model-capability/',
  };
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
