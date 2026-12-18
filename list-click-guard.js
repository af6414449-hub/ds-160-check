/** Distinguish a click from a gesture that moved or scrolled the list. */
export function createClickGuard() {
  let press = null, scrollVersion = 0;
  return {
    down(row, x, y) { press = { row, x, y, scrollVersion }; },
    scroll() { scrollVersion++; },
    cancel() { press = null; },
    click(row, x, y, keyboard = false) {
      if (keyboard) { press = null; return true; }
      const valid = press && press.row === row && press.scrollVersion === scrollVersion
        && Math.hypot(x - press.x, y - press.y) <= 8;
      press = null;
      return Boolean(valid);
    }
  };
}
