// Cancels superseded reads and rejects late completions even when transport ignores cancellation.
export function createLatestRequest() {
  let generation = 0;
  let controller: AbortController | null = null;
  return {
    // Starts the newest operation and aborts the previous operation's reads.
    begin() {
      controller?.abort();
      const active = new AbortController();
      controller = active;
      const current = ++generation;
      return { signal: active.signal, cancel: () => active.abort(), isCurrent: () => current === generation && !active.signal.aborted };
    },
    // Rejects pending completions when the view, selection or session is discarded.
    invalidate() {
      generation += 1;
      controller?.abort();
    },
  };
}
