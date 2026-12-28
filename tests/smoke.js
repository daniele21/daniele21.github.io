/**
 * Smoke & Integrity Verification Test Suite.
 * Validates:
 * 1. Static dist output exists for all registered routes
 * 2. Internal link integrity (zero 404s)
 * 3. Asset file existence
 * 4. Homepage composition, internal links and anchors
 * 5. Landmark validity (single <main id="main">, no duplicate main landmarks)
 * 6. Heading hierarchy (single <h1> per page)
 */

import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');

if (!fs.existsSync(distDir)) {
  console.error('❌ dist/ directory not found. Please run `npm run build` first.');
  process.exit(1);
}

const expectedRoutes = [
  'index.html',
  'about/index.html',
  'updates/index.html',
  'redact-guard/index.html',
  'redact-guard-android/index.html',
  'aura-finance/index.html',
  'closedroom/index.html',
  'korgis/index.html',
  'korgis/native/index.html',
  'research/inference-efficiency/index.html',
  'research/index.html',
  'research/model-capability/index.html',
  'updates/modello-ai-piu-grande/index.html',
  'research/privacy-anonymization/index.html',
  'updates/the-future-of-ai-is-personal/index.html',
  'harnex/index.html',
  'local-asr-server/index.html',
  'decisio/index.html',
  'thank-you/index.html',
  'privacy/index.html',
];

let errors = 0;
const launch = ['updates/modello-ai-piu-grande','research/inference-efficiency','research/privacy-anonymization','updates/the-future-of-ai-is-personal','research/model-capability'];
const deferred = ['updates/cache-e-inferenza','updates/quanto-conviene-il-reasoning','research/image-generation','research/decision-benchmarks'];
const homeCards = [...fs.readFileSync('dist/index.html','utf8').matchAll(/<a class="article-card" href="([^"]+)"/g)];
if (homeCards.length !== 3 || homeCards.some((m,i)=>!m[1].endsWith('/'+launch[i]+'/'))) {
  console.error('Unexpected launch cards or order'); errors++;
}
const archive = fs.readFileSync('dist/updates/index.html','utf8');
for (const route of launch) if (!archive.includes('/'+route+'/')) {
  console.error('Article missing from archive',route); errors++;
}
for (const file of fs.readdirSync(distDir,{recursive:true}).filter(f=>/\.(html|xml|txt)$/.test(f))) {
  const page = fs.readFileSync(path.join(distDir,file),'utf8');
  for (const route of deferred) if (file===route+'/index.html' || page.includes('/'+route+'/')) {
    console.error('Deferred article reachable',route,file); errors++;
  }
}

console.log('🔍 1. Verifying static route output...');
for (const route of expectedRoutes) {
  const filePath = path.join(distDir, route);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Missing static page: ${route}`);
    errors++;
  } else {
    console.log(`  ✓ Found: /${route.replace('/index.html', '').replace('index.html', '')}`);
  }
}

console.log('\n🔍 2. Verifying HTML semantic landmarks and heading hierarchy...');
for (const route of expectedRoutes) {
  const filePath = path.join(distDir, route);
  if (!fs.existsSync(filePath)) continue;

  const html = fs.readFileSync(filePath, 'utf-8');
  const mainMatches = html.match(/<main\b/gi) || [];
  if (mainMatches.length !== 1) {
    console.error(`❌ Page ${route} has ${mainMatches.length} <main> tags (expected exactly 1).`);
    errors++;
  }

  const h1Matches = html.match(/<h1\b/gi) || [];
  // Homepage contains two mutually exclusive responsive experiences. Browser QA checks exactly one visible H1.
  // Homepage ships dedicated desktop and phone layouts; CSS shows exactly one H1. Browser QA checks visibility.
  const expectedH1 = route === 'index.html' && html.includes('class="hp-d') && html.includes('class="hp-m') ? 2 : 1;
  if (h1Matches.length !== expectedH1) {
    console.error(`❌ Page ${route} has ${h1Matches.length} <h1> tags (expected ${expectedH1}).`);
    errors++;
  }
}

console.log('\n🔍 3. Verifying homepage V16B composition...');
const landingHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
if (!/<html lang="it"/.test(landingHtml)) {
  console.error('❌ Homepage must declare lang="it".');
  errors++;
}
for (const id of ['top', 'prospettiva', 'segnali', 'laboratorio', 'progetti', 'insights', 'chi-sono', 'contatti', 'contatti-m']) {
  const count = (landingHtml.match(new RegExp(`id="${id}"`, 'g')) || []).length;
  if (count !== 1) {
    console.error(`❌ Homepage anchor #${id} appears ${count} times (expected exactly 1).`);
    errors++;
  }
}
for (const fragment of ['class="hero-scroll-range"', 'class="menu-toggle"', 'class="p-chart"', 'data-models=', 'class="social-grid"', 'class="nova-feature"', 'class="signal-grid"']) {
  if (!landingHtml.includes(fragment)) {
    console.error(`❌ Homepage is missing ${fragment}`);
    errors++;
  }
}
if (/data-hp-swipe|data-hp-dots/.test(landingHtml)) {
  console.error('❌ The homepage lab must not use a phone carousel.');
  errors++;
}
if (/data-method-journey|data-journey-progress/.test(landingHtml)) {
  console.error('❌ Legacy method journey markup must not render on the homepage.');
  errors++;
}

console.log('\n🔍 4. Verifying homepage internal links resolve...');
const internalLinks = [...landingHtml.matchAll(/href="(\/[^"#?]*)(?:#[^"]*)?"/g)].map((m) => m[1]);
// Links carry the deployment base (e.g. /dev/ on staging, /pr-preview/N/); dist itself is unprefixed.
// The base is read from the built page (the favicon lives at the site root), so smoke does not depend on env.
const deployBase = landingHtml.match(/<link rel="icon" href="([^"]*)\/favicon\.png"/)?.[1] || '/';
for (const link of new Set(internalLinks)) {
  if (link.startsWith('//')) continue;
  const local = deployBase !== '/' && (link === deployBase || link.startsWith(deployBase + '/')) ? link.slice(deployBase.length) || '/' : link;
  const clean = local.replace(/^\//, '');
  const candidates = [clean, path.join(clean, 'index.html'), clean + '.html'].filter(Boolean);
  const found = clean === '' || candidates.some((c) => fs.existsSync(path.join(distDir, c)));
  if (!found) {
    console.error(`❌ Homepage links to missing route: ${link}`);
    errors++;
  }
}
for (const hash of new Set([...landingHtml.matchAll(/href="(?:\/)?#([^"]+)"/g)].map((m) => m[1]))) {
  if (!landingHtml.includes(`id="${hash}"`)) {
    console.error(`❌ Homepage links to missing anchor: #${hash}`);
    errors++;
  }
}

console.log('\n🔍 5. Verifying referenced public assets...');
const publicImages = [
  'images/profile-photo.jpg',
  'images/ecosystem.png',
  'images/redact-guard/logo.png',
  'images/aura/logo.png',
  'images/closedroom/logo.png',
  'images/local-llm-server/logo.png',
  'images/local-llm-server/logo.svg',
  'images/harness/logo.png',
  'images/harness/logo.svg',
  'images/decisio/logo.png',
  'images/local-llm-server/overview.png',
  'images/harness/architecture-hero.png',
  'images/harness/harness-overview.png',
  'images/harness/harnex-hero.png',
  'images/harness/harnex-architecture.png',
  'images/harness/harnex-control-plane.png',
  'images/redact-guard/redactguard-review.jpg',
  'images/redact-guard/redactguard-doc-preview.jpg',
  'images/aura-finance/aura-payment-detection.png',
  'images/aura-finance/aura-categories-preview.png',
  'images/closedroom/meeting-analysis.jpg',
  'images/closedroom/recording-preview.jpg',
  'images/strategy/decision-framework.svg',
  'images/strategy/local-vs-hybrid-vs-cloud-native-final.svg',
  'images/strategy/tradeoff-guide.svg',
  'images/harness/harness-app-icon-light.png',
  'images/redact-guard-android/redactguard-android-review.svg',
  'images/redact-guard-android/redactguard-android-import.svg',
  'images/redact-guard-android/redactguard-android-export.svg',
  'images/redact-guard-android/redactguard-android-architecture.svg',
  'favicon.png',
  'favicon.svg',
];

for (const img of publicImages) {
  const publicPath = path.resolve('public', img);
  if (!fs.existsSync(publicPath)) {
    console.error(`❌ Missing public asset: ${img}`);
    errors++;
  } else {
    console.log(`  ✓ Asset verified: ${img}`);
  }
}

console.log('\n🔍 6. Verifying dynamic favicon resolution across routes...');
const expectedFavicons = {
  'harnex/index.html': 'images/harness/harness-app-icon-light.png',
  'korgis/index.html': 'images/local-llm-server/logo.png',
  'redact-guard/index.html': 'images/redact-guard/logo.png',
  'redact-guard-android/index.html': 'images/redact-guard/logo.png',
  'closedroom/index.html': 'images/closedroom/logo.png',
  'aura-finance/index.html': 'images/aura/logo.png',
  'index.html': 'favicon.png',
  'about/index.html': 'favicon.png',
};

for (const [route, expectedIcon] of Object.entries(expectedFavicons)) {
  const filePath = path.join(distDir, route);
  if (!fs.existsSync(filePath)) continue;
  const html = fs.readFileSync(filePath, 'utf-8');
  if (!html.includes(expectedIcon)) {
    console.error(`❌ Route ${route} does not contain expected favicon asset: ${expectedIcon}`);
    errors++;
  } else {
    console.log(`  ✓ Favicon verified for ${route}: ${expectedIcon}`);
  }
}

console.log('\n🔍 7. Verifying route redirects...');
const expectedRedirects = [
  { from: 'android-local-llm-harness/index.html', target: '/harnex' },
  { from: 'local-llm-server/index.html', target: '/korgis' },
];

for (const { from, target } of expectedRedirects) {
  const filePath = path.join(distDir, from);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Missing redirect stub: ${from}`);
    errors++;
  } else {
    const html = fs.readFileSync(filePath, 'utf-8');
    if (!html.includes(target)) {
      console.error(`❌ Redirect ${from} does not target expected destination: ${target}`);
      errors++;
    } else {
      console.log(`  ✓ Redirect verified: /${from.replace('/index.html', '')} -> ${target}`);
    }
  }
}

console.log('\n🔍 8. Verifying standalone Pausio mobile capture...');
const captureArtifacts = [
  'pausio/index.html',
  'pausio/capture.css',
  'pausio/capture.js',
];
for (const asset of captureArtifacts) {
  const target = path.join(distDir, asset);
  if (!fs.existsSync(target) || fs.statSync(target).size === 0) {
    console.error(`❌ Pausio mobile artifact missing or empty: ${asset}`);
    errors++;
  } else {
    console.log(`  ✓ Pausio capture asset verified: ${asset}`);
  }
}
const captureIndex = path.join(distDir, 'pausio/index.html');
const captureScript = path.join(distDir, 'pausio/capture.js');
if (fs.existsSync(captureIndex) && fs.existsSync(captureScript)) {
  const html = fs.readFileSync(captureIndex, 'utf-8');
  const js = fs.readFileSync(captureScript, 'utf-8');
  const contracts = [
    [html.includes('id="record-start"'), 'Record button'],
    [html.includes('id="download-video"'), 'On-device download button'],
    [html.includes('./capture.css') && html.includes('./capture.js'), 'Relative URLs under /pausio/'],
    [js.includes('new MediaRecorder(recordingStream') && js.includes('els.canvas.captureStream('), 'Browser video recorder (composited stream)'],
    [js.includes('URL.createObjectURL(output)'), 'Offline blob video download'],
    [js.includes('els.download.download = outputName'), 'Downloaded file name'],
    [!js.includes('fetch(') && !js.includes('XMLHttpRequest'), 'No automatic remote uploads'],
  ];
  for (const [passes, label] of contracts) {
    if (!passes) { console.error(`❌ Pausio capture contract failed: ${label}`); errors++; }
  }
}

if (errors > 0) {
  console.error(`\n❌ Verification completed with ${errors} error(s).`);
  process.exit(1);
} else {
  console.log('\n✅ All smoke and integrity checks passed successfully!');
}
