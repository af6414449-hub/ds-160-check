// Try the selection-based copy while the click still has user activation.
export async function writeClipboardText(value, doc = document, nav = navigator) {
  const input = doc.createElement('textarea');
  input.value = value;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.left = '0';
  input.style.top = '0';
  input.style.opacity = '0';
  input.style.pointerEvents = 'none';
  input.style.fontSize = '16px';
  const previous = doc.activeElement;
  let copied = false;
  try {
    doc.body.append(input);
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, input.value.length);
    copied = Boolean(doc.execCommand?.('copy'));
  } catch {
    copied = false;
  } finally {
    input.remove();
    previous?.focus?.({ preventScroll: true });
  }
  if (copied) return true;
  try {
    if (!nav.clipboard?.writeText) return false;
    await nav.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
