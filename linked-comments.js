// A comparison between two displayed fields should be visible on both sides.
export function addLinkedComment(left, right, leftMessage, rightMessage = leftMessage) {
  const append = (entry, message) => {
    if (!entry || !message || String(entry.comment || '').split('\n').includes(message)) return;
    entry.comment = [entry.comment, message].filter(Boolean).join('\n');
  };
  append(left, leftMessage);
  if (right !== left) append(right, rightMessage);
}
