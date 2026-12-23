// Pure in-memory session-instance guard (resets on fresh page load/PWA launch,
// persists across tab switches, background resumes, bfcache restores, and re-renders)
let splashCompletedInInstance = false;

export function shouldPlaySplash() {
  if (splashCompletedInInstance) return false;
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return false;
  }
  return true;
}

export function markSplashCompletedInMemory() {
  splashCompletedInInstance = true;
}
