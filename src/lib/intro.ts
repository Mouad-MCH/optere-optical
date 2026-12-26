// The loader tells the page when it's opening, so the hero can play its entrance at the right moment.

let done = false;
const listeners = new Set<() => void>();

export function markIntroDone() {
  if (done) return;
  done = true;
  for (const f of listeners) f();
  listeners.clear();
}

/** Runs `f` once the loader is opening (or right away if there's no loader). Returns an unsubscribe. */
export function onIntroDone(f: () => void): () => void {
  if (done) {
    f();
    return () => {};
  }
  listeners.add(f);
  return () => listeners.delete(f);
}

/**
 * Runs in <head> before the page paints:
 * - skips the loader after the first visit, with reduced motion, or with Save-Data on
 * - marks the hero as "waiting for its entrance" so it doesn't flash before animating
 * `?loader` in the URL forces the loader (for testing).
 */
export const headScript = `(function(){try{var d=document.documentElement,q=location.search.indexOf('loader')>-1,
seen=localStorage.getItem('optere-seen'),still=matchMedia('(prefers-reduced-motion: reduce)').matches,
save=navigator.connection&&navigator.connection.saveData;
if(!q&&(seen||still||save))d.dataset.loader='skip';
d.dataset.intro='pending';setTimeout(function(){delete d.dataset.intro},4000);}catch(e){}})();`;
