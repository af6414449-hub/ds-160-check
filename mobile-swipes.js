// Horizontal swipes leave vertical scrolling and multi-touch gestures alone.
export function swipeAction({ dx, dy, elapsed, list, canReturn, tabIndex, tabCount }) {
  if (elapsed > 900 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return null;
  if (list) return canReturn ? { type: 'return' } : null;
  if (dx > 0 && tabIndex === 0) return { type: 'list' };
  const next = tabIndex + (dx > 0 ? -1 : 1);
  return tabIndex >= 0 && next >= 0 && next < tabCount ? { type: 'tab', index: next } : null;
}

export function installMobileSwipes(getAction, perform) {
  let start = null, suppressClickUntil = 0;
  window.addEventListener('touchstart', event => {
    if (!window.matchMedia('(max-width: 700px)').matches || event.touches.length !== 1
        || event.target.closest('input, textarea, select, [contenteditable], button')) { start = null; return; }
    const touch = event.touches[0];
    start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }, { passive: true });
  window.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  window.addEventListener('touchend', event => {
    if (!start || event.touches.length || !event.changedTouches.length) { start = null; return; }
    const touch = event.changedTouches[0];
    const action = getAction({ dx: touch.clientX - start.x, dy: touch.clientY - start.y, elapsed: Date.now() - start.time });
    start = null;
    if (!action) return;
    if (event.cancelable) event.preventDefault();
    suppressClickUntil = Date.now() + 400;
    perform(action);
  }, { passive: false });
  window.addEventListener('click', event => {
    if (Date.now() < suppressClickUntil) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
}
