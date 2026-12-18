export function createUploadQueue(process, onIdle = () => {}, onError = () => {}) {
  const pending = [];
  let running = false;

  async function drain() {
    try {
      while (pending.length) {
        const batch = pending.shift();
        try { await process(batch); }
        catch (error) { onError(error); }
      }
    } finally {
      running = false;
      onIdle();
    }
  }

  return function enqueue(batch) {
    pending.push(batch);
    if (!running) {
      running = true;
      void drain();
    }
  };
}
