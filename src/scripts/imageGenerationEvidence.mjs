// Same normalized camera rectangle for all source resolutions.
export function cropViewport(region, zoom) {
  if (![1, 8, 10, 12].includes(zoom) || ![region.x, region.y].every(v => Number.isFinite(v) && v >= 0 && v <= 1)) throw new Error('Invalid crop');
  const w = 1 / zoom;
  const clamp = v => Math.max(0, Math.min(1 - w, v));
  return { x: clamp(region.x - w / 2), y: clamp(region.y - w / 2), w };
}

export function initializeImageEvidence(panel) {
  if (!(panel instanceof HTMLElement)) return;
  const q = key => panel.querySelector('[data-ig-' + key + ']');
  const manifest = JSON.parse(panel.dataset.manifest);
  const baseUrl = panel.dataset.base;
  let index = 0, baseline = 'original', zoom = manifest.items[0].region.zoom;
  const image = (node, file) => {
    const url = baseUrl + file;
    if (node.getAttribute('src') !== url) node.src = url;
  };
  const setSplit = value => {
    const p = Math.max(0, Math.min(100, value));
    q('split').value = String(p);
    q('after-layer').style.clipPath = 'inset(0 0 0 ' + p + '%)';
    q('line').style.left = p + '%';
  };
  const pressed = (selector, value, key) => panel.querySelectorAll(selector).forEach(button => button.setAttribute('aria-pressed', String(button.dataset[key] === String(value))));
  const render = () => {
    const item = manifest.items[index];
    const rect = cropViewport(item.region, zoom);
    q('error').hidden = true;
    image(q('before'), item.artifacts[baseline].file);
    image(q('after'), item.artifacts.refined.file);
    image(q('full'), item.artifacts.original.file);
    for (const node of [q('before'), q('after')]) {
      Object.assign(node.style, {width: 100 / rect.w + '%', height: 100 / rect.w + '%', left: -100 * rect.x / rect.w + '%', top: -100 * rect.y / rect.w + '%'});
      if (node.complete && !node.naturalWidth) q('error').hidden = false;
    }
    Object.assign(q('roi').style, {left: rect.x * 100 + '%', top: rect.y * 100 + '%', width: rect.w * 100 + '%', height: rect.w * 100 + '%'});
    q('zoom').textContent = zoom + '×';
    q('scene').textContent = item.name;
    q('generator').textContent = baseline === 'original' ? item.generator : 'Lanczos';
    q('role').textContent = baseline === 'original' ? 'ORIGINAL' : 'CONVENTIONAL UPSCALE';
    q('size').textContent = baseline === 'original' ? '1024 × 1024' : '4096 × 4096';
    if(q('note'))q('note').textContent = baseline === 'original' ? 'See the visual change from native image to AI-enhanced output.' : 'Compare two 4096 × 4096 outputs from the same source; isolate the contribution of AI enhancement. Source: ' + item.generator + '.';
    pressed('[data-ig-item]', index, 'igItem');
    pressed('[data-ig-base]', baseline, 'igBase');
    pressed('[data-ig-level]', zoom, 'igLevel');
  };
  // Parent initializes only once per root; no dataset sentinel survives a DOM clone.
  panel.querySelectorAll('[data-thumb]').forEach(node => { node.src = node.dataset.thumb; });
  panel.querySelectorAll('[data-ig-item]').forEach(button => button.addEventListener('click', () => { index = Number(button.dataset.igItem); zoom = manifest.items[index].region.zoom; render(); }));
  panel.querySelectorAll('[data-ig-base]').forEach(button => button.addEventListener('click', () => { baseline = button.dataset.igBase; render(); }));
  panel.querySelectorAll('[data-ig-level]').forEach(button => button.addEventListener('click', () => { zoom = Number(button.dataset.igLevel); render(); }));
  q('split').addEventListener('input', () => setSplit(Number(q('split').value)));
  for (const node of [q('before'), q('after')]) node.addEventListener('error', () => { q('error').hidden = false; });
  const photo = q('photo');
  let activePointer = null;
  const move = event => {
    const r = photo.getBoundingClientRect();
    if (r.width) setSplit((event.clientX - r.left) / r.width * 100);
  };
  photo.addEventListener('pointerdown', event => { if (!event.isPrimary || event.button !== 0) return; activePointer = event.pointerId; photo.setPointerCapture(event.pointerId); move(event); });
  photo.addEventListener('pointermove', event => { if (activePointer === event.pointerId) move(event); });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) photo.addEventListener(name, () => { activePointer = null; });
  q('watch')?.addEventListener('click', () => {
    image(q('video'), manifest.video.file);
    q('dialog').showModal();
    q('video').play().catch(() => {});
  });
  q('close')?.addEventListener('click', () => q('dialog').close());
  q('dialog')?.addEventListener('close', () => q('video').pause());
  render();
  setSplit(50);
}

