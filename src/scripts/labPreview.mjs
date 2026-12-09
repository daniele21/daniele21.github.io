// A silent MP4 behaves like a GIF, but permits pause and avoids offscreen playback.
export function shouldPlayPreview({ visible, pageVisible, paused, reducedMotion, manual }) {
  return visible && pageVisible && !paused && (!reducedMotion || manual);
}

const initialized = new WeakSet();

export function initializeLabPreviews() {
  document.querySelectorAll('[data-lab-preview]').forEach(root => {
    const video = root.querySelector('[data-lab-video]');
    const button = root.querySelector('[data-lab-toggle]');
    const icon = root.querySelector('[data-lab-icon]');
    if (!video || !button || !icon || initialized.has(root)) return;
    initialized.add(root);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, paused = false, manual = false, failed = false, pending = false;
    let observer;
    const updateButton = () => {
      button.setAttribute('aria-label', video.paused ? 'Play experiment preview' : 'Pause experiment preview');
      icon.textContent = video.paused ? '▶' : 'Ⅱ';
    };
    const sync = async () => {
      const play = !failed && shouldPlayPreview({visible, pageVisible: !document.hidden, paused, reducedMotion: motion.matches, manual});
      if (!play) {
        video.pause();
        updateButton();
        return;
      }
      if (!video.paused || pending) return;
      pending = true;
      video.muted = true;
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      try {
        await video.play();
      } catch {
        // Autoplay may be blocked by browser settings; keep the explicit play control.
      } finally {
        pending = false;
        if (!shouldPlayPreview({visible, pageVisible: !document.hidden, paused, reducedMotion: motion.matches, manual})) video.pause();
        updateButton();
      }
    };
    button.hidden = false;
    button.addEventListener('click', () => {
      paused = !video.paused || pending;
      manual = !paused;
      if (manual) visible = true;
      sync();
    });
    video.addEventListener('playing', () => { video.setAttribute('data-playing-frame', ''); updateButton(); });
    video.addEventListener('pause', updateButton);
    video.addEventListener('error', () => { failed = true; video.removeAttribute('data-playing-frame'); button.hidden = true; });
    const onMotion = () => { manual = false; sync(); };
    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .4;
        sync();
      }, {threshold: [.4]});
      observer.observe(video);
    } else {
      // Without a visibility observer, leave playback under explicit user control.
      paused = true;
    }
    document.addEventListener('astro:before-swap', () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', onMotion);
      paused = true;
      video.pause();
      initialized.delete(root);
    }, {once: true});
  });
}
