import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
// Page assertions need a build: they run in `npm run verify` and skip in the pre-build test step of the deploy.
const built = { skip: !fs.existsSync('dist/about/index.html') && 'site not built' };

const page = fs.readFileSync('src/pages/about.astro', 'utf8');
const read = path => fs.readFileSync(path, 'utf8');

test('Italian biography connects the home, career, speaking and lab across deployment bases', built, () => {
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /lang="it"/);
  assert.match(page, /ProfilePage/);
  const html = read('dist/about/index.html');
  const home = read('dist/index.html');
  for (const id of ['percorso','interventi']) {
    assert.ok(html.includes('id="' + id + '"'));
    assert.match(home, new RegExp('/about/?#' + id));
  }
  for (const id of ['laboratorio','prospettiva']) {
    assert.ok(home.includes('id="' + id + '"'));
    assert.ok(html.includes('/#' + id));
  }
  assert.ok(fs.existsSync('dist/images/nova-111-2022.webp'));
  assert.match(html, /details\/recommendations/);
  assert.match(html, /mailto:.*?Invito%20evento/);
});

test('public career facts distinguish employers, education and independent work', () => {
  for (const item of ['Accenture','Gruppo Distribuzione','Sky Italia','Talentware','Politecnico di Milano','Nova 111','80+ articoli','150+ progetti','Ricerca indipendente']) {
    assert.ok(page.includes(item), item);
  }
  assert.doesNotMatch(page, /70%|30%|five.nines|CVPR|Gold Impact Writer|150\+ (mentees|people mentored)|Data Scientist Manager|70B.*competitive|guarantee true data sovereignty/i);
  assert.match(page, /Local AI First/);
  assert.match(page, /youtube\.com/);
  assert.match(page, /community\.codemotion\.com/);
});

test('brand logos are local, accessible and not links; the two media previews are links', built, () => {
  const html = read('dist/about/index.html');
  for (const asset of ['stai-tuned.webp','profession-ai.svg','deep-learning-italia.webp','podcast-data-scientist.webp','aperitech-cover.webp']) {
    assert.ok(fs.existsSync('dist/images/about/'+asset), asset);
    assert.ok(html.includes('/images/about/'+asset), asset);
  }
  const teaching = html.match(/<section class="teaching"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(teaching);
  assert.equal((teaching.match(/<a\b/g) || []).length, 1, 'Only the LinkedIn invitation is linked');
  const media = html.match(/<section id="interventi"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(media);
  assert.equal((media.match(/class="media-link"/g) || []).length, 2);
  assert.match(media, /26 aprile 2022/);
});

test('community aggregates are consistent on both pages and disclose observation dates', built, async () => {
  const { communityLabels, checkedCommunityUpdate, validateCommunitySnapshot } = await import('../src/lib/social-community.mjs');
  const snapshot = JSON.parse(read('public/evidence/community/linkedin.json'));
  const labels = communityLabels(snapshot);
  const html = read('dist/about/index.html');
  const home = read('dist/index.html');
  for (const label of [labels.followers, labels.followersDate]) {
    assert.ok(html.includes(label), label);

  }
  assert.ok(html.includes(labels.posts));
  assert.ok(html.includes(labels.postsPeriod));
  assert.ok(html.includes(labels.impressions));
  for (const count of [snapshot.followers.count,snapshot.posts90d.count,snapshot.impressions90d.count]) {
    assert.ok(home.includes(count.toLocaleString('it-IT',{useGrouping:'always'})));
  }
  assert.ok(home.includes('Impression sommate per post'));
  assert.ok(home.includes(new Date(snapshot.followers.observedOn).toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})));
  assert.match(html, /Impression sommate per post/);
  assert.deepEqual(checkedCommunityUpdate(snapshot, snapshot), snapshot);
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, privateRows: [] }));
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, followers: { ...snapshot.followers, count: -1 } }));
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, posts90d: { ...snapshot.posts90d, from: snapshot.posts90d.through } }));
  assert.throws(() => checkedCommunityUpdate(snapshot, { ...snapshot, followers: { ...snapshot.followers, observedOn: '2020-01-01' } }));
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, impressions90d: undefined }), /structure/);
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, impressions90d: { ...snapshot.impressions90d, count: -1 } }), /count/);
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, impressions90d: { ...snapshot.impressions90d, count: null } }), /count/);
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, impressions90d: { ...snapshot.impressions90d, from: '2026-09-26', through: '2026-12-24' } }), /windows must match/);
  const oldWindow = { from: '2020-01-01', through: '2020-03-30' };
  assert.throws(() => checkedCommunityUpdate(snapshot, {
    ...snapshot,
    posts90d: { ...snapshot.posts90d, ...oldWindow },
    impressions90d: { ...snapshot.impressions90d, ...oldWindow },
  }), /newer observation/);
  assert.equal(communityLabels({ ...snapshot, impressions90d: { ...snapshot.impressions90d, count: 230365 } }).impressions, '230.000+ impression');
  assert.equal(communityLabels({ ...snapshot, followers: { ...snapshot.followers, count: 10001 } }).followers, '10.000+');
});
