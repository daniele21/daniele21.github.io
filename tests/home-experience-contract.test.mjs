import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildView, homeLead, compareToBest, pts } from '../src/lib/mcb-observatory.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('src/pages/index.astro');
const css = read('src/styles/homepage.css');
const copy = read('src/content/locales/it/homepage.ts');
const signals = read('src/content/locales/it/signals.ts');
const evidence = read('src/lib/homepage-evidence.ts');
const header = read('src/components/layout/SiteHeader.astro');
const footer = read('src/components/layout/SiteFooter.astro');
const commonIt = read('src/content/locales/it/common.ts');
const i18n = read('src/content/i18n.ts');
const sections = ['HomeHero', 'HomeLab', 'HomeSignals', 'HomePerspective', 'HomeProjects', 'HomeInsights', 'HomeAbout'];
const component = (name) => read(`src/components/homepage/${name}.astro`);
const liveView = buildView(JSON.parse(read('public/evidence/model-capability/v2/advanced.json')));
const liveModel = { view: liveView, lead: homeLead(liveView) };

test('homepage is Italian and composes the v7 narrative in order: vision, evidence, reading, method, delivery', () => {
  assert.match(page, /lang="it"/);
  assert.match(i18n, /DEFAULT_LOCALE: Locale = 'it'/);
  let cursor = -1;
  for (const name of sections) {
    const at = page.indexOf(`<${name} />`);
    assert.ok(at > cursor, `${name} missing or out of order`);
    cursor = at;
  }
  assert.doesNotMatch(page, /data-method-journey|journeyPathModel|MobileHome/, 'legacy method journey must not render');
});

test('every section ships a dedicated desktop and phone layout from one data source', () => {
  for (const name of sections) {
    const source = component(name);
    assert.match(source, /class="hp-d[ "]/, `${name} lacks a desktop layout`);
    assert.match(source, /class="hp-m[ "]/, `${name} lacks a phone layout`);
    assert.match(source, /from '\.\.\/\.\.\/content'/, `${name} must read copy from the shared content entrypoint`);
  }
  assert.match(css, /@media \(max-width: 959px\) \{\s*\.hp-d \{ display: none !important; \}\s*\.hp-m \{ display: block; \}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('section anchors are unique and shared by both layouts', () => {
  const ids = sections.flatMap((name) => [...component(name).matchAll(/<section[^>]*\sid="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual(ids, ['top', 'laboratorio', 'segnali', 'prospettiva', 'progetti', 'insights', 'chi-sono']);
  const about = component('HomeAbout');
  assert.match(about, /id="contatti"/);
  assert.match(about, /id="contatti-m"/);
  assert.match(read('src/scripts/homepage.ts'), /contatti-m/);
});

test('signals separate measurement, reading, implication and falsifier, without a conviction badge', () => {
  const count = (signals.match(/^\s{4}id: '/gm) || []).length;
  assert.equal(count, 3);
  for (const field of ['horizon:', 'thesis:', 'why:', 'observed:', 'sourceHref:', 'reading:', 'business:', 'changeMind:', 'territory:']) {
    assert.equal((signals.match(new RegExp('^\\s{4,}' + field + " ['{]", 'gm')) || []).length, 3, `each signal needs ${field}`);
  }
  assert.match(signals, /Il modello migliore non è sempre la scelta migliore\./);
  // Each signal points to its own experiment, not to a generic homepage anchor.
  const hrefs = [...signals.matchAll(/sourceHref: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ['research/inference-efficiency/', 'research/model-capability/live/', 'research/privacy-anonymization/']);
  const rendered = component('HomeSignals');
  assert.doesNotMatch(rendered, /conviction|Convinzione/);
  for (const label of ['observedLabel', 'readingLabel', 'businessLabel', 'changeMindLabel']) assert.match(rendered, new RegExp(label));
});

test('lab figures are derived from published evidence, never hand-typed', () => {
  assert.match(evidence, /public\/evidence\/model-capability\/v2\/advanced\.json/);
  assert.match(evidence, /public\/evidence\/privacy-anonymization\/v1\/portfolio-summary\.json/);
  assert.match(evidence, /homeLead/);
  assert.match(evidence, /content\/research\/inferenceEfficiency/);
  const lab = component('HomeLab');
  assert.doesNotMatch(lab + copy, /84[.,]8|81[.,]4|73[.,]8|17[.,]6|2[.,]3%|7[.,]15|2[.,]53/);
  assert.match(lab, /non una classifica globale/, 'model result must keep its scope');
  assert.match(lab, /view\.hardware/, 'model result must name the measured hardware');
  assert.doesNotMatch(lab, /data-hp-swipe|data-hp-dots/, 'no phone carousel: studies are listed, not swiped');
});

test('built homepage shows the computed evidence with its scope', { skip: !existsSync(new URL('../dist/index.html', import.meta.url)) }, () => {
  const html = read('dist/index.html');
  // The model card follows the daily MCB sync: expected figures come from the same snapshot, not from literals.
  const { view, lead } = liveModel;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/'/g, '&#39;');
  for (const fragment of [...(() => { const h = compareToBest(lead.alt || lead.best, lead.best, view.models.length); return [h.display, h.unit, h.pre.trim(), h.ref]; })(), ...lead.rows.map((m) => pts(m.score)), `Esplora le ${view.models.length} configurazioni`, 'non una classifica globale', 'research/inference-efficiency/', 'research/privacy-anonymization/', 'Tutti gli esperimenti']) {
    assert.ok(html.includes(fragment) || html.includes(esc(fragment)), `built homepage missing ${fragment}`);
  }
});

test('personal brand: employee-safe copy and LinkedIn as the main contact channel', () => {
  const all = copy + signals + sections.map(component).join('');
  assert.doesNotMatch(all, /Sky Italia|70%|consulenza|pacchetto/i);
  assert.match(copy, /Scrivimi su LinkedIn/);
  assert.match(component('HomeAbout'), /socialLinks\.linkedin/);
  assert.match(commonIt, /disclaimer: 'Progetti e opinioni personali, non del mio datore di lavoro\.'/);
  assert.match(footer, /ftr\.disclaimer/);
});

test('shared header uses Italian navigation, the contact CTA and a phone menu below 960px', () => {
  assert.match(commonIt, /cta: \{ label: 'Scrivimi', href: '#contatti'/);
  assert.match(header, /hdr\.cta/);
  assert.match(header, /@media \(max-width: 959px\)/);
  const site = read('src/content/locales/it/site.ts');
  const labels = [...site.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['Laboratorio', 'Segnali', 'Progetti', 'Articoli', 'Chi sono'], 'lab first, then signals, projects, articles, about');
  assert.match(site, /label: 'Laboratorio', href: '#laboratorio'/);
});

test('hero: strategist positioning, one primary CTA to the lab, ideas as the secondary path', () => {
  assert.match(copy, /role: 'AI Strategist & Builder'/);
  assert.match(commonIt, /brandRole: 'AI Strategist & Builder'/);
  assert.match(copy, /primary: \{ label: 'Esplora il laboratorio', href: '#laboratorio' \}/);
  assert.match(copy, /secondary: \{ label: 'Le mie idee sull’AI', href: '#segnali' \}/);
  const hero = component('HomeHero');
  assert.match(hero, /hp-hero-alt/, 'phone secondary CTA is a text link');
  // Section names never depend on a heading hidden in the other layout.
  for (const name of sections) assert.doesNotMatch(component(name), /<section[^>]*aria-labelledby/, `${name} section label must not point at a layout-only heading`);
});

test('phone interactions are progressive enhancements with accessible semantics', () => {
  const persp = component('HomePerspective');
  assert.match(persp, /role="tablist"/);
  assert.match(persp, /role="tabpanel"/);
  assert.match(persp, /aria-controls=/);
  const script = read('src/scripts/homepage.ts');
  assert.match(script, /ArrowRight/);
  assert.match(script, /inert/);
  assert.match(page, /data-hp-sticky inert/);
  assert.match(script, /getElementById\('laboratorio'\)/, 'sticky contact bar waits until the lab is behind the reader');
  assert.doesNotMatch(read('src/scripts/home-lab.ts'), /requestAnimationFrame/, 'the lab figure is shown immediately, never counted up');
});

test('editorial portraits use optimized assets and are separated from measured evidence', () => {
  for (const file of ['portrait-local-ai-mac-mini.webp', 'portrait-ai-strategy-whiteboard.webp', 'portrait-facing-right-ai.webp']) {
    assert.ok(existsSync(new URL('../public/images/portraits/' + file, import.meta.url)), file);
  }
  assert.match(copy, /Ritratto editoriale elaborato con AI/);
  const photo = component('HomeEditorialPhoto');
  assert.match(photo, /loading="lazy"/);
  assert.match(photo, /import\.meta\.env\.BASE_URL/);
  const lab = component('HomeLab');
  const mobile = lab.slice(lab.indexOf('<div class="hp-m">'));
  assert.ok(mobile.indexOf('data-mcb-live-entry="home-phone"') < mobile.indexOf('<HomeEditorialPhoto kind="lab"'));
  for (const [name, kind] of [['HomeLab', 'lab'], ['HomePerspective', 'strategy'], ['HomeAbout', 'about']]) {
    assert.equal(component(name).split('<HomeEditorialPhoto kind="' + kind + '"').length - 1, 2, name);
  }
});
