import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync('src/pages/about.astro', 'utf8');
const read = path => fs.readFileSync(path, 'utf8');

test('Italian biography connects the home, career, speaking and lab across deployment bases', () => {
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

test('brand logos are local, accessible and not links; the two media previews are links', () => {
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

test('community aggregates are consistent on both pages and disclose observation dates', async () => {
  const { communityLabels, checkedCommunityUpdate, validateCommunitySnapshot } = await import('../src/lib/social-community.mjs');
  const snapshot = JSON.parse(read('public/evidence/community/linkedin.json'));
  const labels = communityLabels(snapshot);
  const html = read('dist/about/index.html');
  const home = read('dist/index.html');
  for (const label of [labels.followers, labels.followersDate]) {
    assert.ok(html.includes(label), label);
    assert.ok(home.includes(label), label);
  }
  assert.ok(html.includes(labels.posts));
  assert.ok(html.includes(labels.postsPeriod));
  assert.deepEqual(checkedCommunityUpdate(snapshot, snapshot), snapshot);
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, privateRows: [] }));
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, followers: { ...snapshot.followers, count: -1 } }));
  assert.throws(() => validateCommunitySnapshot({ ...snapshot, posts90d: { ...snapshot.posts90d, from: snapshot.posts90d.through } }));
  assert.throws(() => checkedCommunityUpdate(snapshot, { ...snapshot, followers: { ...snapshot.followers, observedOn: '2020-01-01' } }));
  assert.equal(communityLabels({ ...snapshot, followers: { ...snapshot.followers, count: 10001 } }).followers, '10.000+');
});
