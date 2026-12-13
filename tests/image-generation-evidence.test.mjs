import test from 'node:test';
import assert from 'node:assert/strict';
import { cropViewport } from '../src/scripts/imageGenerationEvidence.mjs';
import { readFileSync } from 'node:fs';

test('full frame and reviewed crop geometry are identical across resolutions', () => {
  for (const zoom of [1,8,10,12]) for (const x of [0,.206,.5,.95,1]) for (const y of [0,.149,.5,1]) {
    const r = cropViewport({x,y},zoom);
    assert.ok(r.x >= 0 && r.y >= 0 && r.x+r.w <= 1+1e-10 && r.y+r.w <= 1+1e-10);
    assert.equal(r.w, 1/zoom);
    if (zoom === 1) assert.deepEqual(r,{x:0,y:0,w:1});
  }
  assert.throws(() => cropViewport({x:.5,y:.5},0));
  assert.throws(() => cropViewport({x:NaN,y:.5},10));
});

test('image evidence stays gated on real exported assets and preserves the other tabs', () => {
  const parent = readFileSync(new URL('../src/components/landing/ExperimentResultsExplorer.astro',import.meta.url),'utf8');
  assert.match(parent,/existsSync\(manifestPath\)/);
  assert.match(parent,/Incomplete image-generation evidence export/);
  assert.match(parent,/track.id === 'image-generation' && imageManifest/);
  assert.match(parent,/initializeImageEvidence\(imagePanel\)/);
  assert.match(parent,/setHidden\(standardPanel, isImage \|\| isInference\)/);
  assert.match(parent,/setHidden\(inferencePanel, !isInference\)/);
  assert.match(parent,/renderMcbOverview\(data, tab\)/);
  assert.match(parent,/renderRedactGuard\(data, tab\)/);
});

test('the comparison exposes the correct scope and accessible controls', () => {
  const component = readFileSync(new URL('../src/components/landing/ImageSuperResolutionExplorer.astro',import.meta.url),'utf8');
  assert.match(component,/Lanczos 4K/);
  assert.match(component,/Kandinsky ImageSR 2.0/);
  assert.match(component,/type="range"[^>]+aria-label="Comparison split position"/);
  assert.match(component,/generated details|Added detail is plausible/);
  assert.match(component,/preload="none"/);
  assert.doesNotMatch(component,/\bautoplay\b/);
});
